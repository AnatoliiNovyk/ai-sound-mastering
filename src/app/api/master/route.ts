
import {NextRequest, NextResponse} from 'next/server';
import {
  masterTrackWithPresets,
  MasterTrackWithPresetsInput,
  MasterTrackWithPresetsOutput
} from '@/ai/flows/master-track-with-presets';
import { v4 as uuidv4 } from 'uuid';
import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { promisify } from 'util';

const writeFile = promisify(fs.writeFile);
const readFile = promisify(fs.readFile);
const unlink = promisify(fs.unlink);

export const config = {
  api: {
    bodyParser: false,
  },
};

const jobStore = new Map<string, { status: 'processing' | 'completed' | 'failed'; url?: string; error?: string }>();

async function processAudioWithFfmpeg(inputBuffer: Buffer, params: MasterTrackWithPresetsOutput): Promise<Buffer> {
    const tempDir = os.tmpdir();
    const inputFilePath = path.join(tempDir, `${uuidv4()}_input.mp3`);
    const outputFilePath = path.join(tempDir, `${uuidv4()}_output.mp3`);

    await writeFile(inputFilePath, inputBuffer);

    return new Promise((resolve, reject) => {
        const loudnormFilter = 'loudnorm=I=-14:TP=-1.5:LRA=11';
        const eqFilter = `equalizer=f=100:width_type=h:width=200:t=q:g=${params.equalizer.bass},equalizer=f=1000:width_type=h:width=500:t=q:g=${params.equalizer.mid},equalizer=f=10000:width_type=h:width=2000:t=q:g=${params.equalizer.treble}`;
        const compressorFilter = `acompressor=threshold=${params.compression.threshold}dB:ratio=${params.compression.ratio}:attack=${params.compression.attack}:release=${params.compression.release}:makeup=${params.postProcessing.makeUpGain}`;
        const limiterFilter = 'alimiter=limit=0.9:level_in=1.0:level_out=1.0:attack=5:release=50:asc=0:asc_level=1';

        const filterComplex = `${loudnormFilter},${eqFilter},${compressorFilter},${limiterFilter}`;

        console.log('Applying FFmpeg filters:', filterComplex);

        ffmpeg(inputFilePath)
            .audioFilters(filterComplex.split(','))
            .on('end', async () => {
                try {
                    const outputBuffer = await readFile(outputFilePath);
                    await unlink(inputFilePath);
                    await unlink(outputFilePath);
                    resolve(outputBuffer);
                } catch (err) {
                    reject(err);
                }
            })
            .on('error', async (err) => {
                console.error('FFmpeg processing error:', err);
                try {
                    if (fs.existsSync(inputFilePath)) await unlink(inputFilePath);
                    if (fs.existsSync(outputFilePath)) await unlink(outputFilePath);
                } catch (e) { /* ignore */ }
                reject(err);
            })
            .save(outputFilePath);
    });
}

async function processMasteringJob(jobId: string, audioBuffer: Buffer, mimeType: string, preset: MasterTrackWithPresetsInput['preset']) {
    try {
        const aiParams = await masterTrackWithPresets({ audioDataUri: '', preset });
        
        console.log(`Job ${jobId}: Received AI params`, aiParams);

        const masteredBuffer = await processAudioWithFfmpeg(audioBuffer, aiParams);

        const base64 = masteredBuffer.toString('base64');
        const masteredAudioDataUri = `data:${mimeType};base64,${base64}`;

        jobStore.set(jobId, { status: 'completed', url: masteredAudioDataUri });
    } catch (error) {
        console.error(`Mastering job ${jobId} failed:`, error);
        let errorMessage = error instanceof Error ? error.message : 'Unknown error';
        jobStore.set(jobId, { status: 'failed', error: errorMessage });
    }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get('audioFile') as File | null;
    const fileUrl = formData.get('fileUrl') as string | null; // Нова опція
    const preset = formData.get('preset') as string | null;

    if (!preset) {
      return NextResponse.json({ error: 'Preset is required.' }, { status: 400 });
    }

    let buffer: Buffer;
    let mimeType = 'audio/mpeg'; // Default

    if (audioFile && audioFile.size > 0) {
        buffer = Buffer.from(await audioFile.arrayBuffer());
        mimeType = audioFile.type;
    } else if (fileUrl) {
        // Логіка читання локального файлу з URL (/api/files?name=...)
        const urlObj = new URL(fileUrl, 'http://localhost'); // dummy base
        const fileName = urlObj.searchParams.get('name');
        
        if (!fileName) {
             return NextResponse.json({ error: 'Invalid file URL.' }, { status: 400 });
        }

        const tempDir = os.tmpdir();
        const filePath = path.join(tempDir, 'aura_uploads', path.basename(fileName));

        if (!fs.existsSync(filePath)) {
            return NextResponse.json({ error: 'File not found on server.' }, { status: 404 });
        }

        buffer = fs.readFileSync(filePath);
        // Mime type detection logic (simplified)
        if (fileName.endsWith('.wav')) mimeType = 'audio/wav';
    } else {
        return NextResponse.json({ error: 'No audio file or URL provided.' }, { status: 400 });
    }

    const jobId = uuidv4();
    jobStore.set(jobId, { status: 'processing' });
    
    processMasteringJob(jobId, buffer, mimeType, preset as MasterTrackWithPresetsInput['preset']);

    return NextResponse.json({ jobId });
  } catch (error) {
    console.error('Error handling POST request:', error);
    return NextResponse.json({ error: 'Error processing request' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get('jobId');

    if (!jobId) {
        return NextResponse.json({ error: 'Job ID is required.' }, { status: 400 });
    }

    const job = jobStore.get(jobId);

    if (!job) {
        return NextResponse.json({ error: 'Job not found.' }, { status: 404 });
    }

    return NextResponse.json(job);
}
