import {NextRequest, NextResponse} from 'next/server';
import formidable, {File} from 'formidable';
import {
  analyzeTrackForGenre,
} from '@/ai/flows/analyze-track-for-genre';
import {fileToDataUri} from '@/lib/file-utils';

export const config = {
  api: {
    bodyParser: false,
  },
};

async function formidableParse(
  req: NextRequest
): Promise<{fields: formidable.Fields; files: formidable.Files}> {
    return new Promise((resolve, reject) => {
        const form = formidable({});
        // The 'req' object in App Router is not a standard Node.js request object.
        // We need to adapt it to what formidable expects.
        // This is a common pattern for using formidable with Next.js App Router.
        form.parse(req as any, (err, fields, files) => {
            if (err) {
                return reject(err);
            }
            resolve({ fields, files });
        });
    });
}

export async function POST(req: NextRequest) {
  try {
    const {files} = await formidableParse(req);
    const audioFile = files.audioFile?.[0];

    if (!audioFile) {
      return NextResponse.json({error: 'No audio file uploaded.'}, {status: 400});
    }
    if (audioFile.size === 0) {
      return NextResponse.json({ error: "Empty file uploaded." }, { status: 400 });
    }

    const audioDataUri = await fileToDataUri(audioFile as any);
    const result = await analyzeTrackForGenre({audioDataUri});
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error handling POST request:', error);
    const errorMessage = error instanceof Error ? error.message : 'Error processing request.';
    return NextResponse.json({error: errorMessage}, {status: 500});
  }
}
