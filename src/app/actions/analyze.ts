'use server';

import { analyzeTrackForGenre, AnalyzeTrackForGenreOutput } from '@/ai/flows/analyze-track-for-genre';
import { fileToDataUri } from './utils';

export async function analyzeTrackAction(formData: FormData): Promise<AnalyzeTrackForGenreOutput> {
    const trackFile = formData.get('track') as File;
    if (!trackFile || trackFile.size === 0) {
        throw new Error("Файл треку не було завантажено або він порожній.");
    }
    const audioDataUri = await fileToDataUri(trackFile);
    return await analyzeTrackForGenre({ audioDataUri });
}
