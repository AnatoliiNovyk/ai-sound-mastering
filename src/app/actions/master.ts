'use server';

import { masterTrackWithPresets, MasterTrackWithPresetsInput, MasterTrackWithPresetsOutput } from '@/ai/flows/master-track-with-presets';

export async function masterTrackAction(input: MasterTrackWithPresetsInput): Promise<MasterTrackWithPresetsOutput> {
    if (!input.audioDataUri) {
        throw new Error("Аудіодані не надано.");
    }
    if (!input.preset) {
        throw new Error("Необхідно вказати пресет.");
    }

    const result = await masterTrackWithPresets(input);
    return result;
}
