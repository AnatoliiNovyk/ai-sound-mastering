'use server';

/**
 * @fileOverview Analyzes an audio track to detect and tag its genre.
 *
 * - analyzeTrackForGenre - A function that handles the genre analysis process.
 * - AnalyzeTrackForGenreInput - The input type for the analyzeTrackForGenre function.
 * - AnalyzeTrackForGenreOutput - The return type for the analyzeTrackForGenre function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const genreOptions = z.enum([
  'EDM',
  'Hip-Hop',
  'Pop',
  'Rock',
  'Classical',
  'Jazz',
  'Drum & Bass',
  'Neurofunk',
]);

const AnalyzeTrackForGenreInputSchema = z.object({
  audioDataUri: z
    .string()
    .describe(
      "The audio track data as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type AnalyzeTrackForGenreInput = z.infer<typeof AnalyzeTrackForGenreInputSchema>;

const AnalyzeTrackForGenreOutputSchema = z.object({
  genre: genreOptions.describe('The detected genre of the audio track.'),
});
export type AnalyzeTrackForGenreOutput = z.infer<typeof AnalyzeTrackForGenreOutputSchema>;

export async function analyzeTrackForGenre(input: AnalyzeTrackForGenreInput): Promise<AnalyzeTrackForGenreOutput> {
  return analyzeTrackForGenreFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeTrackForGenrePrompt',
  input: {schema: AnalyzeTrackForGenreInputSchema},
  output: {schema: AnalyzeTrackForGenreOutputSchema},
  prompt: `You are an expert in music genre classification. Your task is to analyze the provided audio track and classify it into one of the following genres. You must choose only one genre from this list:

- EDM
- Hip-Hop
- Pop
- Rock
- Classical
- Jazz
- Drum & Bass
- Neurofunk

Audio Track: {{media url=audioDataUri}}

Respond with the most appropriate genre from the list.`,
});

const analyzeTrackForGenreFlow = ai.defineFlow(
  {
    name: 'analyzeTrackForGenreFlow',
    inputSchema: AnalyzeTrackForGenreInputSchema,
    outputSchema: AnalyzeTrackForGenreOutputSchema,
  },
  async input => {
    // This now makes a real call to the Gemini AI model.
    const {output} = await prompt(input);
    return output!;
  }
);
