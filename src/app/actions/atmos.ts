'use server';

import { generateDolbyAtmosMaster, GenerateDolbyAtmosMasterOutput } from '@/ai/flows/generate-dolby-atmos-master';
import { z } from 'zod';

const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

const schema = z.object({
    stems: z.array(z.instanceof(File)),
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
    const validatedFields = schema.safeParse({
        stems: formData.getAll('stems'),
        layout: formData.get('layout'),
    });

    if (!validatedFields.success) {
        return {
            status: 'error',
            message: 'Invalid form data.',
        };
    }

    const { stems, layout } = validatedFields.data;

    try {
        const stemsDataUris = await Promise.all(stems.map(stem => 
            new Promise<string>((resolve, reject) => {
                const fileReader = new FileReader();
                fileReader.onload = (e) => resolve(e.target?.result as string);
                fileReader.onerror = (e) => reject(new Error('File reading failed'));
                const blob = new Blob([stem], { type: stem.type });
                fileReader.readAsDataURL(blob);
            })
        ));

        const result = await generateDolbyAtmosMaster({ stemsDataUris, layoutConfig: layout });
        return { status: 'success', data: result };

    } catch (error) {
        console.error('Error in generateAtmosMasterAction:', error);
        return { status: 'error', message: 'Failed to generate Atmos master.' };
    }
}
