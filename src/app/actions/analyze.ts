'use server';

import { analyzeTrackForGenre, AnalyzeTrackForGenreInput, AnalyzeTrackForGenreOutput } from '@/ai/flows/analyze-track-for-genre';

export async function analyzeTrackAction(input: AnalyzeTrackForGenreInput): Promise<AnalyzeTrackForGenreOutput> {
    if (!input.audioDataUri) {
        throw new Error("Аудіодані не надано.");
    }
    return await analyzeTrackForGenre(input);
}
