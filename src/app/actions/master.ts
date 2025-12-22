'use server';

import { masterTrackWithPresets, MasterTrackWithPresetsOutput } from '@/ai/flows/master-track-with-presets';
import { z } from 'zod';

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
        const buffer = Buffer.from(await track.arrayBuffer());
        const audioDataUri = `data:${track.type};base64,${buffer.toString('base64')}`;

        const result = await masterTrackWithPresets({ audioDataUri, preset });
        return { status: 'success', data: result };

    } catch (error) {
        console.error('Error in masterTrackAction:', error);
        return { status: 'error', message: 'Failed to master track.' };
    }
}
