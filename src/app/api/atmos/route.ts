import {NextRequest, NextResponse} from 'next/server';
import formidable from 'formidable';
import {
  generateDolbyAtmosMaster,
  GenerateDolbyAtmosMasterInput,
} from '@/ai/flows/generate-dolby-atmos-master';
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
    const form = formidable({ multiples: true });
    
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
    const {fields, files} = await formidableParse(req);
    const layoutConfig = fields.layoutConfig?.[0];
    const stems = files.stems;

    if (!stems || !Array.isArray(stems) || stems.length < 2) {
      return NextResponse.json({error: 'At least two stems are required.'}, {status: 400});
    }
    if (!layoutConfig) {
        return NextResponse.json({error: 'Layout configuration is required.'}, {status: 400});
    }

    const stemsDataUris = await Promise.all(stems.map(file => fileToDataUri(file as any)));

    const result = await generateDolbyAtmosMaster({
        stemsDataUris,
        layoutConfig: layoutConfig as GenerateDolbyAtmosMasterInput['layoutConfig'],
    });
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error handling POST request:', error);
    const errorMessage = error instanceof Error ? error.message : 'Error processing request.';
    return NextResponse.json({error: errorMessage}, {status: 500});
  }
}
