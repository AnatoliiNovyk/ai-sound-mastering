'use server';

import { masterTrackWithPresets, MasterTrackWithPresetsOutput } from '@/ai/flows/master-track-with-presets';
import { z } from 'zod';

const schema = z.object({
    track: z.any(),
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
    const parsed = schema.safeParse({
        track: formData.get('track'),
        preset: formData.get('preset'),
    });

    if (!parsed.success) {
        return {
            status: 'error',
            message: 'Invalid form data.',
        };
    }

    const { track, preset } = parsed.data;

    if (!(track instanceof File)) {
        return {
            status: 'error',
            message: 'Track is not a valid file.',
        };
    }

    try {
        const buffer = Buffer.from(await track.arrayBuffer());
        const audioDataUri = `data:${track.type};base64,${buffer.toString('base64')}`;

        const result = await masterTrackWithPresets({ audioDataUri, preset });
        return { status: 'success', data: result };

    } catch (error) {
        console.error('Error in masterTrackAction:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return { status: 'error', message: `Failed to master track: ${errorMessage}` };
    }
}
