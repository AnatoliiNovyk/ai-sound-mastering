import {NextRequest, NextResponse} from 'next/server';
import {type NextApiRequest} from 'next';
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
  const formidableReq = req as unknown as NextApiRequest;
  return new Promise((resolve, reject) => {
    const form = formidable({ multiple: true });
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
