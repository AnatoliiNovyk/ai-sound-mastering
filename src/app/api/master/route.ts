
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
        // 1. Loudness Normalization (to -14 LUFS standard target before processing)
        // usage: loudnorm=I=-14:TP=-1.5:LRA=11
        const loudnormFilter = 'loudnorm=I=-14:TP=-1.5:LRA=11';

        // 2. Equalizer
        // Using lowshelf/highshelf for bass/treble is more natural for mastering than simple peaking filters
        // bass: lowshelf, treble: highshelf, mid: peaking
        const eqFilter = `equalizer=f=100:width_type=h:width=200:t=q:g=${params.equalizer.bass},equalizer=f=1000:width_type=h:width=500:t=q:g=${params.equalizer.mid},equalizer=f=10000:width_type=h:width=2000:t=q:g=${params.equalizer.treble}`;
        
        // 3. Compressor
        // Note: acompressor syntax is different from some plugins.
        // attack/release are in milliseconds.
        // We use a soft knee for musicality.
        const compressorFilter = `acompressor=threshold=${params.compression.threshold}dB:ratio=${params.compression.ratio}:attack=${params.compression.attack}:release=${params.compression.release}:makeup=${params.postProcessing.makeUpGain}`;

        // 4. Limiter (Safety)
        // FIXED: 'limit' parameter expects a linear value (0.0 - 1.0), NOT dB.
        // -1.0 dB is approximately 0.89 in linear scale (10^(-1/20) ~= 0.891).
        // Using limit=0.9 for safety.
        // level_in=1.0 (input gain 0dB), level_out=1.0 (output gain 0dB)
        const limiterFilter = 'alimiter=limit=0.9:level_in=1.0:level_out=1.0:attack=5:release=50:asc=0:asc_level=1';

        // Combine filters in chain
        // Order: Loudnorm -> EQ -> Compressor -> Limiter
        const filterComplex = `${loudnormFilter},${eqFilter},${compressorFilter},${limiterFilter}`;

        console.log('Applying FFmpeg filters:', filterComplex);

        ffmpeg(inputFilePath)
            .audioFilters(filterComplex.split(',')) // Split by comma to pass as array/varargs if needed, or pass full string if supported. fluent-ffmpeg supports array.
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
                console.error('FFmpeg processing error:', err); // Log the detailed FFmpeg error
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
        
        if (typeof errorMessage === 'string' && (errorMessage.includes('503') || errorMessage.includes('Service Unavailable'))) {
            errorMessage = 'Модель перевантажена. Будь ласка, спробуйте пізніше.';
        }
        
        jobStore.set(jobId, { status: 'failed', error: errorMessage });
    }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get('audioFile') as File | null;
    const preset = formData.get('preset') as string | null;

    if (!audioFile || audioFile.size === 0) {
      return NextResponse.json({ error: 'No valid audio file uploaded.' }, { status: 400 });
    }

    if (!preset) {
      return NextResponse.json({ error: 'Preset is required.' }, { status: 400 });
    }

    const buffer = Buffer.from(await audioFile.arrayBuffer());
    
    const jobId = uuidv4();
    jobStore.set(jobId, { status: 'processing' });
    
    processMasteringJob(jobId, buffer, audioFile.type, preset as MasterTrackWithPresetsInput['preset']);

    return NextResponse.json({ jobId });
  } catch (error) {
    console.error('Error handling POST request:', error);
    let errorMessage = error instanceof Error ? error.message : 'Error processing request.';
    let status = 500;
    
    if (typeof errorMessage === 'string' && (errorMessage.includes('503') || errorMessage.includes('Service Unavailable'))) {
        status = 503;
        errorMessage = 'Модель перевантажена. Будь ласка, спробуйте пізніше.';
    }

    return NextResponse.json({ error: errorMessage }, { status });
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
