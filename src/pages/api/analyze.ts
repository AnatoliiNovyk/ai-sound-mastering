import type { NextApiRequest, NextApiResponse } from 'next';
import { analyzeTrackForGenre, AnalyzeTrackForGenreOutput } from '@/ai/flows/analyze-track-for-genre';
import formidable from 'formidable';
import fs from 'fs';

export const config = {
    api: {
        bodyParser: false,
    },
};

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse<AnalyzeTrackForGenreOutput | { error: string }>
) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const form = formidable({});
        const [fields, files] = await form.parse(req);

        const trackFile = Array.isArray(files.track) ? files.track[0] : undefined;

        if (!trackFile) {
            return res.status(400).json({ error: 'No track file uploaded.' });
        }

        // Add check for empty file
        if (trackFile.size === 0) {
            return res.status(400).json({ error: 'File size should be greater than 0.' });
        }


        const audioData = fs.readFileSync(trackFile.filepath);
        const audioDataUri = `data:${trackFile.mimetype};base64,${audioData.toString('base64')}`;

        const result = await analyzeTrackForGenre({ audioDataUri });
        
        // Clean up temp file
        fs.unlinkSync(trackFile.filepath);
        
        return res.status(200).json(result);

    } catch (error) {
        console.error('Error in /api/analyze:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        return res.status(500).json({ error: errorMessage });
    }
}
