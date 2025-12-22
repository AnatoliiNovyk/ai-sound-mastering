'use server';

import { masterTrackWithPresets, MasterTrackWithPresetsInput, MasterTrackWithPresetsOutput } from '@/ai/flows/master-track-with-presets';
import { z } from 'zod';

const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

const schema = z.object({
    track: z.instanceof(File),
    preset: z.enum(['EDM', 'Hip-Hop', 'Pop', 'Rock', 'Classical', 'Jazz']),
});

type ActionResponse<T> = {
    status: 'success';
    data: T;
} | {
    status: 'error';
    message: string;
};

export async function masterTrackAction(
    formData: FormData
): Promise<ActionResponse<MasterTrackWithPresetsOutput>> {
    const validatedFields = schema.safeParse({
        track: formData.get('track'),
        preset: formData.get('preset'),
    });

    if (!validatedFields.success) {
        return {
            status: 'error',
            message: 'Invalid form data.',
        };
    }

    const { track, preset } = validatedFields.data;

    try {
        const audioDataUri = await new Promise<string>((resolve, reject) => {
            const fileReader = new FileReader();
            fileReader.onload = (e) => resolve(e.target?.result as string);
            fileReader.onerror = (e) => reject(new Error('File reading failed'));
            const blob = new Blob([track], { type: track.type });
            fileReader.readAsDataURL(blob);
        });

        const result = await masterTrackWithPresets({ audioDataUri, preset });
        return { status: 'success', data: result };

    } catch (error) {
        console.error('Error in masterTrackAction:', error);
        return { status: 'error', message: 'Failed to master track.' };
    }
}
