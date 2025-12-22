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
    .enum(['EDM', 'Hip-Hop', 'Pop', 'Classical'])
    .describe('The mastering preset to use.'),
});
export type MasterTrackWithPresetsInput = z.infer<typeof MasterTrackWithPresetsInputSchema>;

const MasterTrackWithPresetsOutputSchema = z.object({
  masteredAudioUrl: z.string().describe('The URL of the mastered audio file.'),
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

  The available presets are: EDM, Hip-Hop, Pop, Classical.

  Input audio: {{media url=audioDataUri}}
  Mastering preset: {{{preset}}}

  Return the URL of the mastered audio file.
  `,
});

const masterTrackWithPresetsFlow = ai.defineFlow(
  {
    name: 'masterTrackWithPresetsFlow',
    inputSchema: MasterTrackWithPresetsInputSchema,
    outputSchema: MasterTrackWithPresetsOutputSchema,
  },
  async input => {
    // Here, we would typically call an external AI mastering API with the
    // audio data and the selected preset. For this example, we'll just
    // return a dummy URL.

    // const {text} = await ai.generate({
    //   prompt: `Master the song for  + ${input.preset}`,
    //   model: googleAI.model('gemini-2.5-flash'),
    // });

    const {output} = await masterTrackWithPresetsPrompt(input);
    return output!;
  }
);
