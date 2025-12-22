
import {NextRequest, NextResponse} from 'next/server';
import {
  masterTrackWithPresets,
  MasterTrackWithPresetsInput,
} from '@/ai/flows/master-track-with-presets';
import { v4 as uuidv4 } from 'uuid';

export const config = {
  api: {
    bodyParser: false,
  },
};

// In-memory store for job statuses. In a production app, use a database or cache like Redis.
const jobStore = new Map<string, { status: 'processing' | 'completed' | 'failed'; url?: string; error?: string }>();

async function processMasteringJob(jobId: string, audioDataUri: string, preset: MasterTrackWithPresetsInput['preset']) {
    try {
        const result = await masterTrackWithPresets({ audioDataUri, preset });
        jobStore.set(jobId, { status: 'completed', url: result.masteredAudioDataUri });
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

    const buffer = await audioFile.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const audioDataUri = `data:${audioFile.type};base64,${base64}`;

    const jobId = uuidv4();
    jobStore.set(jobId, { status: 'processing' });
    
    // Run the job in the background. Don't await it.
    processMasteringJob(jobId, audioDataUri, preset as MasterTrackWithPresetsInput['preset']);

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
