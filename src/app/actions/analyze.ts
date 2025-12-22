'use server';

import { analyzeTrackForGenre, AnalyzeTrackForGenreOutput } from '@/ai/flows/analyze-track-for-genre';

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
    const track = formData.get('track');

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
