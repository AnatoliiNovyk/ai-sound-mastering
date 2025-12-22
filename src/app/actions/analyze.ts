'use server';

import { analyzeTrackForGenre, AnalyzeTrackForGenreOutput } from '@/ai/flows/analyze-track-for-genre';
import { z } from 'zod';

// Define the schema for the form data
const schema = z.object({
    track: z.instanceof(File),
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
    const validatedFields = schema.safeParse({
        track: formData.get('track'),
    });

    if (!validatedFields.success) {
        return {
            status: 'error',
            message: 'Invalid form data.',
        };
    }
    
    const { track } = validatedFields.data;

    try {
        const buffer = Buffer.from(await track.arrayBuffer());
        const audioDataUri = `data:${track.type};base64,${buffer.toString('base64')}`;

        const result = await analyzeTrackForGenre({ audioDataUri });
        return { status: 'success', data: result };

    } catch (error) {
        console.error('Error in analyzeTrackAction:', error);
        return { status: 'error', message: 'Failed to analyze track.' };
    }
}
