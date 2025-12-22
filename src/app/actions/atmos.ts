'use server';

import { generateDolbyAtmosMaster, GenerateDolbyAtmosMasterInput, GenerateDolbyAtmosMasterOutput } from '@/ai/flows/generate-dolby-atmos-master';

export async function generateAtmosMasterAction(input: GenerateDolbyAtmosMasterInput): Promise<GenerateDolbyAtmosMasterOutput> {
    if (!input.stemsDataUris || input.stemsDataUris.length < 2) {
        throw new Error("Потрібно принаймні два стеми.");
    }
     if (!input.layoutConfig) {
        throw new Error("Необхідно вказати конфігурацію.");
    }

    return await generateDolbyAtmosMaster(input);
}
