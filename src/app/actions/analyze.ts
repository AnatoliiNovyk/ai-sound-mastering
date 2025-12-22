'use server';

import { analyzeTrackForGenre, AnalyzeTrackForGenreOutput } from '@/ai/flows/analyze-track-for-genre';
import { z } from 'zod';

const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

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
        const audioDataUri = await new Promise<string>((resolve, reject) => {
            const fileReader = new FileReader();
            fileReader.onload = (e) => resolve(e.target?.result as string);
            fileReader.onerror = (e) => reject(new Error('File reading failed'));
            
            // HACK: Need to polyfill Blob/File for server-side
            const blob = new Blob([track], { type: track.type });
            fileReader.readAsDataURL(blob);
        });

        const result = await analyzeTrackForGenre({ audioDataUri });
        return { status: 'success', data: result };

    } catch (error) {
        console.error('Error in analyzeTrackAction:', error);
        return { status: 'error', message: 'Failed to analyze track.' };
    }
}
