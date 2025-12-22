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
    const formData = await req.formData();
    const form = formidable({});
    
    // We need to convert the FormData to a format that formidable can understand.
    // This is a bit of a hack, but it works.
    const formidableReq = {
        headers: req.headers,
        [Symbol.asyncIterator]: async function* () {
            for (const [key, value] of formData.entries()) {
                if (value instanceof Blob) {
                    yield `Content-Disposition: form-data; name="${key}"; filename="${value.name}"\r\n`;
                    yield `Content-Type: ${value.type}\r\n\r\n`;
                    yield* value.stream();
                    yield '\r\n';
                } else {
                    yield `Content-Disposition: form-data; name="${key}"\r\n\r\n`;
                    yield value;
                    yield '\r\n';
                }
            }
        }
    } as any;

    return new Promise((resolve, reject) => {
        form.parse(formidableReq, (err, fields, files) => {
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
