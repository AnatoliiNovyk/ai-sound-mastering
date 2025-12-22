
'use server';

/**
 * @fileOverview This file defines a Genkit flow for mastering a track with presets.
 *
 * It includes the `masterTrackWithPresets` function, which takes an audio file and a mastering preset as input,
 * and returns the URL of the mastered audio file.
 *
 * - masterTrackWithPresets - Masters a track using a specified preset.
 * - MasterTrackWithPresetsInput - The input type for the masterTrackWithPresets function.
 * - MasterTrackWithPresetsOutput - The return type for the masterTrackWithPresets function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

const MasterTrackWithPresetsInputSchema = z.object({
  audioDataUri: z
    .string()
    .describe(
      'The audio file to master, as a data URI that must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' 
    ),
  preset: z
    .enum(['EDM', 'Hip-Hop', 'Pop', 'Rock', 'Classical', 'Jazz'])
    .describe('The mastering preset to use.'),
});
export type MasterTrackWithPresetsInput = z.infer<typeof MasterTrackWithPresetsInputSchema>;

const MasterTrackWithPresetsOutputSchema = z.object({
  masteredAudioUrl: z.string().describe('The data URI of the mastered audio file.'),
});
export type MasterTrackWithPresetsOutput = z.infer<typeof MasterTrackWithPresetsOutputSchema>;

export async function masterTrackWithPresets(input: MasterTrackWithPresetsInput): Promise<MasterTrackWithPresetsOutput> {
  return masterTrackWithPresetsFlow(input);
}

const masterTrackWithPresetsPrompt = ai.definePrompt({
  name: 'masterTrackWithPresetsPrompt',
  input: {schema: MasterTrackWithPresetsInputSchema},
  output: {schema: MasterTrackWithPresetsOutputSchema},
  prompt: `You are an expert audio mastering engineer. You will master the provided audio track according to the specified preset.

  The available presets are: EDM, Hip-Hop, Pop, Rock, Classical, Jazz.

  Input audio: {{media url=audioDataUri}}
  Mastering preset: {{{preset}}}

  Return the mastered audio as a data URI.
  `,
});

const masterTrackWithPresetsFlow = ai.defineFlow(
  {
    name: 'masterTrackWithPresetsFlow',
    inputSchema: MasterTrackWithPresetsInputSchema,
    outputSchema: MasterTrackWithPresetsOutputSchema,
  },
  async input => {
    // Here, we would typically call an external AI mastering API.
    // For this example, we'll just return the original audio data URI
    // to simulate a mastered track for A/B comparison.
    // A real implementation would return a new data URI with the mastered audio.
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate network latency

    return {
      masteredAudioUrl: input.audioDataUri,
    };
  }
);
