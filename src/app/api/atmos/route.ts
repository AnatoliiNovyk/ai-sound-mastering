import {NextRequest, NextResponse} from 'next/server';
import {
  generateDolbyAtmosMaster,
  GenerateDolbyAtmosMasterInput,
} from '@/ai/flows/generate-dolby-atmos-master';

export const config = {
  api: {
    bodyParser: false,
  },
};

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const layoutConfig = formData.get('layoutConfig') as string | null;
    const stems = formData.getAll('stems') as File[];

    if (!stems || stems.length < 2 || stems.some(s => s.size === 0)) {
      return NextResponse.json({error: 'At least two valid stems are required.'}, {status: 400});
    }
    if (!layoutConfig) {
        return NextResponse.json({error: 'Layout configuration is required.'}, {status: 400});
    }

    const stemsDataUris = await Promise.all(stems.map(async (file) => {
        const buffer = await file.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        return `data:${file.type};base64,${base64}`;
    }));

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
