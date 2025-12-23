'use server';

/**
 * @fileOverview This file defines a Genkit flow that generates FFmpeg parameters for mastering.
 *
 * It includes the `masterTrackWithPresets` function.
 * Instead of processing audio directly, it returns a configuration object (JSON)
 * that instructs how to process the audio using FFmpeg.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const MasterTrackWithPresetsInputSchema = z.object({
  audioDataUri: z
    .string()
    .describe(
      "The audio file context (optional for this specific prompt)." 
    ).optional(),
  preset: z
    .enum(['EDM', 'Hip-Hop', 'Pop', 'Rock', 'Classical', 'Jazz', 'Drum & Bass', 'Neurofunk'])
    .describe('The mastering preset to use.'),
});
export type MasterTrackWithPresetsInput = z.infer<typeof MasterTrackWithPresetsInputSchema>;

// Updated schema with safer, more musical ranges
const MasterTrackWithPresetsOutputSchema = z.object({
  equalizer: z.object({
    bass: z.number().describe("Gain for low frequencies (100Hz) in dB. Range: -5 to 5. Be subtle."),
    mid: z.number().describe("Gain for mid frequencies (1000Hz) in dB. Range: -4 to 4. Be subtle."),
    treble: z.number().describe("Gain for high frequencies (10000Hz) in dB. Range: -5 to 5. Be subtle."),
  }),
  compression: z.object({
    threshold: z.number().describe("Compression threshold in dB. Range: -25 to -10. Don't over-compress."),
    ratio: z.number().describe("Compression ratio. Range: 1.2 to 4. Keep it musical."),
    attack: z.number().describe("Attack time in ms. Range: 5 to 100. Slower attack preserves transients."),
    release: z.number().describe("Release time in ms. Range: 50 to 500."),
  }),
  // We remove explicit normalization target from AI output because we will handle standard normalization 
  // programmatically in the FFmpeg chain (e.g., to -14 LUFS) to ensure consistency.
  // Instead, we ask for "makeUpGain" to compensate for compression.
  postProcessing: z.object({
      makeUpGain: z.number().describe("Make-up gain in dB to restore volume after compression. Range: 0 to 6.")
  })
});
export type MasterTrackWithPresetsOutput = z.infer<typeof MasterTrackWithPresetsOutputSchema>;

export async function masterTrackWithPresets(input: MasterTrackWithPresetsInput): Promise<MasterTrackWithPresetsOutput> {
  return masterTrackWithPresetsFlow(input);
}

const masterTrackWithPresetsPrompt = ai.definePrompt({
  name: 'masterTrackWithPresetsPrompt',
  input: {schema: MasterTrackWithPresetsInputSchema},
  output: {schema: MasterTrackWithPresetsOutputSchema},
  prompt: `You are a world-class mastering engineer known for transparent, musical processing. Your goal is to enhance the track, not to change its character drastically.

  Genre/Preset: {{{preset}}}

  Based on this genre, provide safe and musical mastering parameters.
  
  GUIDELINES:
  - Equalizer: Use gentle boosts/cuts (max +/- 3-4dB). Avoid drastic changes.
  - Compression: The goal is "glue" and control, not destruction. Use low ratios (1.5:1 to 3:1).
  - Attack: Keep attack times slow enough (>10ms) to preserve the punch/transients of drums.
  - Release: Set release to breathe with the tempo (typically 100-300ms).

  Generate the JSON configuration for these tools.
  `,
});

const masterTrackWithPresetsFlow = ai.defineFlow(
  {
    name: 'masterTrackWithPresetsFlow',
    inputSchema: MasterTrackWithPresetsInputSchema,
    outputSchema: MasterTrackWithPresetsOutputSchema,
  },
  async input => {
    const { output } = await masterTrackWithPresetsPrompt(input);
    return output!;
  }
);
