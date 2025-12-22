import {NextRequest, NextResponse} from 'next/server';
import {type NextApiRequest} from 'next';
import formidable from 'formidable';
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
