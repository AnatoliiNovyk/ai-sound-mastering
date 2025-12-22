import {NextRequest, NextResponse} from 'next/server';
import {
  analyzeTrackForGenre,
} from '@/ai/flows/analyze-track-for-genre';

export const config = {
  api: {
    bodyParser: false,
  },
};

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get('audioFile') as File | null;

    if (!audioFile || audioFile.size === 0) {
      return NextResponse.json({error: 'No valid audio file uploaded.'}, {status: 400});
    }

    // Convert ArrayBuffer to Buffer, then to data URI
    const buffer = await audioFile.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const audioDataUri = `data:${audioFile.type};base64,${base64}`;

    const result = await analyzeTrackForGenre({audioDataUri});
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error handling POST request:', error);
    const errorMessage = error instanceof Error ? error.message : 'Error processing request.';
    return NextResponse.json({error: errorMessage}, {status: 500});
  }
}
