import {NextRequest, NextResponse} from 'next/server';
import {
  analyzeTrackForGenre,
} from '@/ai/flows/analyze-track-for-genre';

export const config = {
  api: {
    bodyParser: false,
  },
};

// Helper function to convert a file to a data URI
function fileToDataUri(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result);
            } else {
                reject(new Error("Failed to read file as Data URI"));
            }
        };
        reader.onerror = (error) => {
            reject(error);
        };
        // This is a workaround to use FileReader in Node.js environment
        const blob = new Blob([file]);
        reader.readAsDataURL(blob);
    });
}

// Helper to convert stream to buffer
async function streamToBuffer(stream: ReadableStream<Uint8Array>): Promise<Buffer> {
    const chunks: Buffer[] = [];
    const reader = stream.getReader();
    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks);
}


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
