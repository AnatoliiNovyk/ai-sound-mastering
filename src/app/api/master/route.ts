import {NextRequest, NextResponse} from 'next/server';

export const config = {
  api: {
    bodyParser: false,
  },
};

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get('audioFile') as File | null;
    // preset is not used for now, but we keep it for future use
    const preset = formData.get('preset') as string | null;

    if (!audioFile || audioFile.size === 0) {
      return NextResponse.json({error: 'No valid audio file uploaded.'}, {status: 400});
    }

    if (!preset) {
        return NextResponse.json({error: 'Preset is required.'}, {status: 400});
    }

    // Convert file to data URI to simulate mastering
    const buffer = await audioFile.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const audioDataUri = `data:${audioFile.type};base64,${base64}`;
    
    return NextResponse.json({ masteredAudioDataUri: audioDataUri });

  } catch (error) {
    console.error('Error handling POST request:', error);
    const errorMessage = error instanceof Error ? error.message : 'Error processing request.';
    return NextResponse.json({error: errorMessage}, {status: 500});
  }
}
