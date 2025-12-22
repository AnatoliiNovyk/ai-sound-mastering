'use server';

import { masterTrackWithPresets, MasterTrackWithPresetsInput, MasterTrackWithPresetsOutput } from '@/ai/flows/master-track-with-presets';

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
    const track = formData.get('track');
    const presetValue = formData.get('preset');

    if (!(track instanceof File)) {
        return {
            status: 'error',
            message: 'Track is not a valid file.',
        };
    }

    const preset = presetValue as MasterTrackWithPresetsInput['preset'];
    const validPresets: MasterTrackWithPresetsInput['preset'][] = ['EDM', 'Hip-Hop', 'Pop', 'Rock', 'Classical', 'Jazz'];
    
    if (!preset || !validPresets.includes(preset)) {
        return {
            status: 'error',
            message: 'Invalid preset provided.',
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
