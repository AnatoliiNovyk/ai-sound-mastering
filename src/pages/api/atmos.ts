import type { NextApiRequest, NextApiResponse } from 'next';
import { generateDolbyAtmosMaster, GenerateDolbyAtmosMasterOutput, GenerateDolbyAtmosMasterInput } from '@/ai/flows/generate-dolby-atmos-master';
import formidable from 'formidable';
import fs from 'fs';

export const config = {
    api: {
        bodyParser: false,
    },
};

const fileToDataUri = (file: formidable.File): string => {
    const audioData = fs.readFileSync(file.filepath);
    return `data:${file.mimetype};base64,${audioData.toString('base64')}`;
};

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse<GenerateDolbyAtmosMasterOutput | { error: string }>
) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const form = formidable({ multiples: true });
        const [fields, files] = await form.parse(req);

        const stemFiles = files.stems;
        const layoutConfig = fields.layoutConfig?.[0] as GenerateDolbyAtmosMasterInput['layoutConfig'];
        
        if (!stemFiles || stemFiles.length < 2) {
            return res.status(400).json({ error: 'At least two stem files are required.' });
        }
        if (!layoutConfig) {
            return res.status(400).json({ error: 'Layout configuration is required.' });
        }

        const stemsDataUris = stemFiles.map(fileToDataUri);

        const result = await generateDolbyAtmosMaster({ stemsDataUris, layoutConfig });
        
        return res.status(200).json(result);

    } catch (error) {
        console.error('Error in /api/atmos:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        return res.status(500).json({ error: errorMessage });
    }
}
