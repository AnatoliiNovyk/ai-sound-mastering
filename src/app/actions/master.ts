'use server';

import { masterTrackWithPresets, MasterTrackWithPresetsInput, MasterTrackWithPresetsOutput } from '@/ai/flows/master-track-with-presets';
import { fileToDataUri } from './utils';

export async function masterTrackAction(formData: FormData): Promise<MasterTrackWithPresetsOutput> {
    const trackFile = formData.get('track') as File;
    const preset = formData.get('preset') as MasterTrackWithPresetsInput['preset'];

    if (!trackFile) {
        throw new Error("Файл треку не було завантажено.");
    }
    if (!preset) {
        throw new Error("Необхідно вказати пресет.");
    }

    const audioDataUri = await fileToDataUri(trackFile);

    // This is still a long-running operation. In a real-world scenario,
    // this server action would trigger a background job (e.g., using Vercel cron,
    // a message queue like RabbitMQ/SQS, or a database-backed job queue).
    // For this prototype, we'll keep it as a long-running server action,
    // which might still time out on serverless functions with short execution limits.
    const result = await masterTrackWithPresets({ audioDataUri, preset });
    return result;
}
