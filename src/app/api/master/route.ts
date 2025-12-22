import {NextRequest, NextResponse} from 'next/server';
import {
  masterTrackWithPresets,
  type MasterTrackWithPresetsInput,
} from '@/ai/flows/master-track-with-presets';

export const config = {
  api: {
    bodyParser: false,
  },
};

// In-memory store for job statuses
const jobStore: Map<
  string,
  {status: 'processing' | 'completed' | 'failed'; url?: string; error?: string}
> = new Map();

// Helper to process the mastering job
const processMasteringJob = async (
  jobId: string,
  audioFile: File,
  preset: MasterTrackWithPresetsInput['preset']
) => {
  try {
    const buffer = await audioFile.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const audioDataUri = `data:${audioFile.type};base64,${base64}`;

    const result = await masterTrackWithPresets({audioDataUri, preset});
    jobStore.set(jobId, {status: 'completed', url: result.masteredAudioDataUri});
    return {status: 'completed', url: result.masteredAudioDataUri};
  } catch (error) {
    console.error(`Job ${jobId} failed:`, error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    jobStore.set(jobId, {status: 'failed', error: errorMessage});
    // Re-throw to be caught by the POST handler
    throw error;
  }
};

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get('audioFile') as File | null;
    const preset = formData.get('preset') as MasterTrackWithPresetsInput['preset'] | null;


    if (!audioFile || audioFile.size === 0) {
      return NextResponse.json({error: 'No valid audio file uploaded.'}, {status: 400});
    }
    if (!preset) {
      return NextResponse.json({error: 'Preset is required.'}, {status: 400});
    }

    const jobId = crypto.randomUUID();
    jobStore.set(jobId, {status: 'processing'});

    // Process in the background, don't block the response
    const result = await processMasteringJob(jobId, audioFile, preset);

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error handling POST request:', error);
    const errorMessage = error instanceof Error ? error.message : 'Error processing request.';
    return NextResponse.json({error: errorMessage}, {status: 500});
  }
}

export async function GET(req: NextRequest) {
  const {searchParams} = new URL(req.url);
  const jobId = searchParams.get('jobId');

  if (!jobId) {
    return NextResponse.json({error: 'jobId is required.'}, {status: 400});
  }

  const job = jobStore.get(jobId);

  if (!job) {
    return NextResponse.json({error: 'Job not found.'}, {status: 404});
  }

  return NextResponse.json(job);
}
