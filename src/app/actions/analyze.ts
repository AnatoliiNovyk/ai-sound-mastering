'use server';

import { analyzeTrackForGenre, AnalyzeTrackForGenreOutput } from '@/ai/flows/analyze-track-for-genre';
import { z } from 'zod';

// Define the schema for the form data, avoiding z.instanceof(File) in server actions
const schema = z.object({
    track: z.any(),
});

type ActionResponse<T> = {
    status: 'success';
    data: T;
} | {
    status: 'error';
    message: string;
};

export async function analyzeTrackAction(
    formData: FormData
): Promise<ActionResponse<AnalyzeTrackForGenreOutput>> {
    const parsed = schema.safeParse({
        track: formData.get('track'),
    });

    if (!parsed.success) {
        return {
            status: 'error',
            message: 'Invalid form data.',
        };
    }

    const { track } = parsed.data;

    if (!(track instanceof File)) {
        return {
            status: 'error',
            message: 'Track is not a valid file.',
        };
    }

    try {
        const buffer = Buffer.from(await track.arrayBuffer());
        const audioDataUri = `data:${track.type};base64,${buffer.toString('base64')}`;

        const result = await analyzeTrackForGenre({ audioDataUri });
        return { status: 'success', data: result };

    } catch (error) {
        console.error('Error in analyzeTrackAction:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return { status: 'error', message: `Failed to analyze track: ${errorMessage}` };
    }
}
