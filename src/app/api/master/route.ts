'use server';

import {masterTrackWithPresets} from '@/ai/flows/master-track-with-presets';
import formidable from 'formidable';
import {fileToDataUri} from '@/app/actions/utils';
import {NextRequest} from 'next/server';

// This is an in-memory store for prototype purposes.
// In a real app, you'd use a database (e.g., Redis, PostgreSQL) to store job statuses.
const jobStore: Map<
  string,
  {
    status: 'processing' | 'completed' | 'failed';
    result?: {masteredAudioDataUri: string};
    error?: string;
  }
> = new Map();

async function formidableParse(req: NextRequest): Promise<{fields: formidable.Fields; files: formidable.Files}> {
  return new Promise((resolve, reject) => {
    const form = formidable({});
    // formidable can't parse FormData from a NextRequest directly, so we need to get the formData and convert it.
    // This is a workaround.
    req.formData().then(formData => {
      const formFields: formidable.Fields = {};
      const formFiles: formidable.Files = {};
      const filePromises: Promise<void>[] = [];

      for (const [key, value] of formData.entries()) {
        if (value instanceof File) {
          if (!formFiles[key]) {
            formFiles[key] = [];
          }
          (formFiles[key] as formidable.File[]).push(value as formidable.File);
        } else {
           if (!formFields[key]) {
            formFields[key] = [];
          }
          (formFields[key] as string[]).push(value);
        }
      }
      
      resolve({ fields: formFields, files: formFiles });
    }).catch(reject);
  });
}


export async function POST(req: NextRequest) {
  try {
    const {fields, files} = await formidableParse(req);

    const preset = fields.preset?.[0];
    const trackFile = files.track?.[0];

    if (!trackFile) {
      return new Response(JSON.stringify({error: 'No track file uploaded.'}), {status: 400});
    }
    if (!preset) {
        return new Response(JSON.stringify({error: 'Preset not specified.'}), {status: 400});
    }

    const jobId = `job_${Date.now()}`;
    jobStore.set(jobId, {status: 'processing'});

    // Don't await this. Run it in the background.
    processMasteringJob(jobId, trackFile, preset as any);

    return new Response(JSON.stringify({jobId}), {status: 202});
  } catch (error) {
    console.error('Error in POST /api/master:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return new Response(JSON.stringify({error: `Failed to start mastering job: ${errorMessage}`}), {status: 500});
  }
}

async function processMasteringJob(
  jobId: string,
  trackFile: formidable.File,
  preset: 'EDM' | 'Hip-Hop' | 'Pop' | 'Rock' | 'Classical' | 'Jazz' | 'Drum & Bass' | 'Neurofunk'
) {
  try {
    const audioDataUri = await fileToDataUri(trackFile);
    const result = await masterTrackWithPresets({audioDataUri, preset});

    jobStore.set(jobId, {status: 'completed', result});
  } catch (error) {
    console.error(`Mastering job ${jobId} failed:`, error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown processing error.';
    jobStore.set(jobId, {status: 'failed', error: errorMessage});
  }
}

export async function GET(req: NextRequest) {
  const {searchParams} = new URL(req.url);
  const jobId = searchParams.get('jobId');

  if (!jobId) {
    return new Response(JSON.stringify({error: 'jobId is required'}), {status: 400});
  }

  const job = jobStore.get(jobId);

  if (!job) {
    return new Response(JSON.stringify({error: 'Job not found'}), {status: 404});
  }
  
  return new Response(JSON.stringify(job), {status: 200});
}
