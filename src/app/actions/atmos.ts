'use server';

import { generateDolbyAtmosMaster, GenerateDolbyAtmosMasterOutput } from '@/ai/flows/generate-dolby-atmos-master';
import { z } from 'zod';

const schema = z.object({
    stems: z.array(z.any()),
    layout: z.string(),
});

type ActionResponse<T> = {
    status: 'success';
    data: T;
} | {
    status: 'error';
    message: string;
};

export async function generateAtmosMasterAction(
    formData: FormData
): Promise<ActionResponse<GenerateDolbyAtmosMasterOutput>> {
    const parsed = schema.safeParse({
        stems: formData.getAll('stems'),
        layout: formData.get('layout'),
    });

    if (!parsed.success) {
        return {
            status: 'error',
            message: 'Invalid form data.',
        };
    }

    const { stems, layout } = parsed.data;

    if (!stems.every(stem => stem instanceof File)) {
        return {
            status: 'error',
            message: 'One or more stems are not valid files.',
        };
    }
    const fileStems = stems as File[];


    try {
        const stemsDataUris = await Promise.all(fileStems.map(async (stem) => {
            const buffer = Buffer.from(await stem.arrayBuffer());
            return `data:${stem.type};base64,${buffer.toString('base64')}`;
        }));

        const result = await generateDolbyAtmosMaster({ stemsDataUris, layoutConfig: layout });
        return { status: 'success', data: result };

    } catch (error) {
        console.error('Error in generateAtmosMasterAction:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return { status: 'error', message: `Failed to generate Atmos master: ${errorMessage}` };
    }
}
