
import { NextRequest, NextResponse } from 'next/server';
import { masterTrackWithPresets } from '@/ai/flows/master-track-with-presets';
import formidable from 'formidable';
import fs from 'fs';
import { Writable } from 'stream';

// This is an in-memory store for job statuses.
// In a real production app, you would use a database like Redis or Firestore.
type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';
interface Job {
  jobId: string;
  status: JobStatus;
  result?: { masteredAudioDataUri: string };
  error?: string;
}
const jobStore = new Map<string, Job>();

// Helper to parse formidable form
const formidableParse = async (req: NextRequest): Promise<{ fields: formidable.Fields; files: formidable.Files }> => {
    const readable = req.body as unknown as NodeJS.ReadableStream;
    const chunks: any[] = [];
    
    for await (const chunk of readable) {
        chunks.push(chunk);
    }

    const form = formidable({});
    
    // We need to buffer the stream and then write to formidable
    const buffer = Buffer.concat(chunks);
    
    return new Promise((resolve, reject) => {
        const writable = new Writable({
            write: (chunk, encoding, callback) => {
                form.parse(Buffer.from(chunk), (err, fields, files) => {
                    if (err) {
                        reject(err);
                        return;
                    }
                    resolve({ fields, files });
                });
                callback();
            }
        });
        writable.write(buffer);
        writable.end();
    });
};


export async function POST(req: NextRequest) {
    try {
        const { fields, files } = await formidableParse(req);
    
        const trackFile = Array.isArray(files.track) ? files.track[0] : undefined;
        const preset = Array.isArray(fields.preset) ? (fields.preset[0] as any) : undefined;
    
        if (!trackFile) {
          return NextResponse.json({ error: 'No track file uploaded.' }, { status: 400 });
        }
        if (!preset) {
          return NextResponse.json({ error: 'Preset is required.' }, { status: 400 });
        }
    
        const jobId = `job-${Date.now()}`;
        jobStore.set(jobId, { jobId, status: 'processing' });
    
        // Don't await this, run it in the background
        processMasteringJob(jobId, trackFile, preset);
        
        return NextResponse.json({ jobId });

    } catch (error) {
        console.error('Error in POST /api/master:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        return NextResponse.json({ error: errorMessage }, { status: 500 });
    }
}

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get('jobId');

    if (!jobId) {
        return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
    }

    const job = jobStore.get(jobId);

    if (!job) {
        return NextResponse.json({ error: 'Job not found' }, { status: 404 });
    }

    // Clean up completed jobs from memory after they are fetched
    if (job.status === 'completed' || job.status === 'failed') {
        jobStore.delete(jobId);
    }

    return NextResponse.json(job);
}


async function processMasteringJob(jobId: string, trackFile: formidable.File, preset: any) {
    try {
        const audioData = fs.readFileSync(trackFile.filepath);
        const audioDataUri = `data:${trackFile.mimetype};base64,${audioData.toString('base64')}`;
        
        const result = await masterTrackWithPresets({ audioDataUri, preset });
        
        jobStore.set(jobId, {
            jobId,
            status: 'completed',
            result: { masteredAudioDataUri: result.masteredAudioDataUri }
        });
    } catch (error) {
        console.error(`Mastering job ${jobId} failed:`, error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred during mastering.';
        jobStore.set(jobId, {
            jobId,
            status: 'failed',
            error: errorMessage
        });
    } finally {
        // Clean up temp file
        fs.unlinkSync(trackFile.filepath);
    }
}
