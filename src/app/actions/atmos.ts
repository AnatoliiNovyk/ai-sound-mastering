'use server';

import { generateDolbyAtmosMaster, GenerateDolbyAtmosMasterInput, GenerateDolbyAtmosMasterOutput } from '@/ai/flows/generate-dolby-atmos-master';
import { fileToDataUri } from './utils';

export async function generateAtmosMasterAction(formData: FormData): Promise<GenerateDolbyAtmosMasterOutput> {
    const stemFiles = formData.getAll('stems') as File[];
    const layoutConfig = formData.get('layoutConfig') as GenerateDolbyAtmosMasterInput['layoutConfig'];

    if (!stemFiles || stemFiles.length < 2) {
        throw new Error("Потрібно принаймні два стеми.");
    }
     if (!layoutConfig) {
        throw new Error("Необхідно вказати конфігурацію.");
    }

    const stemsDataUris = await Promise.all(stemFiles.map(fileToDataUri));

    return await generateDolbyAtmosMaster({ stemsDataUris, layoutConfig });
}
