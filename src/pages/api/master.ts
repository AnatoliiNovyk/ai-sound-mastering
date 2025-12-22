import type { NextApiRequest, NextApiResponse } from 'next';
import { masterTrackWithPresets, MasterTrackWithPresetsOutput, MasterTrackWithPresetsInput } from '@/ai/flows/master-track-with-presets';
import formidable from 'formidable';
import fs from 'fs';

export const config = {
    api: {
        bodyParser: false,
    },
};

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse<{ masteredAudioDataUri: string } | { error: string }>
) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const form = formidable({});
        const [fields, files] = await form.parse(req);

        const trackFile = files.track?.[0];
        const preset = fields.preset?.[0] as MasterTrackWithPresetsInput['preset'];

        if (!trackFile) {
            return res.status(400).json({ error: 'No track file uploaded.' });
        }
        if (!preset) {
            return res.status(400).json({ error: 'Preset is required.' });
        }
        
        const audioData = fs.readFileSync(trackFile.filepath);
        const audioDataUri = `data:${trackFile.mimetype};base64,${audioData.toString('base64')}`;

        const result = await masterTrackWithPresets({ audioDataUri, preset });
        
        return res.status(200).json({ masteredAudioDataUri: result.masteredAudioDataUri });

    } catch (error) {
        console.error('Error in /api/master:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        return res.status(500).json({ error: errorMessage });
    }
}
