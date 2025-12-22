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

const AnalyzeTrackForGenreInputSchema = z.object({
  audioDataUri: z
    .string()
    .describe(
      "The audio track data as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type AnalyzeTrackForGenreInput = z.infer<typeof AnalyzeTrackForGenreInputSchema>;

const AnalyzeTrackForGenreOutputSchema = z.object({
  genre: z.string().describe('The detected genre of the audio track.'),
  confidence: z.number().describe('The confidence level of the genre detection (0-1).'),
});
export type AnalyzeTrackForGenreOutput = z.infer<typeof AnalyzeTrackForGenreOutputSchema>;

export async function analyzeTrackForGenre(input: AnalyzeTrackForGenreInput): Promise<AnalyzeTrackForGenreOutput> {
  return analyzeTrackForGenreFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeTrackForGenrePrompt',
  input: {schema: AnalyzeTrackForGenreInputSchema},
  output: {schema: AnalyzeTrackForGenreOutputSchema},
  prompt: `You are an expert in music genre classification. Analyze the provided audio track and determine its genre. Provide a confidence level for your classification.

Audio Track: {{media url=audioDataUri}}

Respond with the genre and confidence level.`,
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
