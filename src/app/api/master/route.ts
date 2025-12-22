import {NextRequest, NextResponse} from 'next/server';
import {type NextApiRequest} from 'next';
import formidable from 'formidable';
import {
  masterTrackWithPresets,
  type MasterTrackWithPresetsInput,
} from '@/ai/flows/master-track-with-presets';
import {fileToDataUri} from '@/lib/file-utils';

// Disable the default body parser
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

async function formidableParse(
  req: NextRequest
): Promise<{fields: formidable.Fields; files: formidable.Files}> {
  const formidableReq = req as unknown as NextApiRequest;
  return new Promise((resolve, reject) => {
    const form = formidable({});
    form.parse(formidableReq, (err, fields, files) => {
      if (err) {
        return reject(err);
      }
      resolve({fields, files});
    });
  });
}

export async function POST(req: NextRequest) {
  try {
    const {fields, files} = await formidableParse(req);
    const audioFile = files.audioFile?.[0];
    const preset = fields.preset?.[0] as MasterTrackWithPresetsInput['preset'];

    if (!audioFile) {
      return NextResponse.json({error: 'No audio file uploaded.'}, {status: 400});
    }
     if (audioFile.size === 0) {
      return NextResponse.json({ error: "Empty file uploaded." }, { status: 400 });
    }
    if (!preset) {
      return NextResponse.json({error: 'Preset is required.'}, {status: 400});
    }

    const jobId = crypto.randomUUID();
    jobStore.set(jobId, {status: 'processing'});

    // Process in the background, don't await
    (async () => {
      try {
        const audioDataUri = await fileToDataUri(audioFile as any);
        const result = await masterTrackWithPresets({audioDataUri, preset});
        jobStore.set(jobId, {status: 'completed', url: result.masteredAudioDataUri});
      } catch (error) {
        console.error(`Job ${jobId} failed:`, error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        jobStore.set(jobId, {status: 'failed', error: errorMessage});
      }
    })();

    return NextResponse.json({jobId});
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
