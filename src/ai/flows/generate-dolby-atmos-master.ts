'use server';
/**
 * @fileOverview A Dolby Atmos master generation AI agent.
 *
 * - generateDolbyAtmosMaster - A function that handles the Dolby Atmos master generation process.
 * - GenerateDolbyAtmosMasterInput - The input type for the generateDolbyAtmosMaster function.
 * - GenerateDolbyAtmosMasterOutput - The return type for the generateDolbyAtmosMaster function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateDolbyAtmosMasterInputSchema = z.object({
  stemsDataUris: z
    .array(z.string())
    .describe(
      'An array of audio stems, as data URIs that must include a MIME type and use Base64 encoding. Expected format: data:<mimetype>;base64,<encoded_data>.'
    ),
  layoutConfig: z.string().describe('The object-based layout configuration.'),
});
export type GenerateDolbyAtmosMasterInput = z.infer<
  typeof GenerateDolbyAtmosMasterInputSchema
>;

const GenerateDolbyAtmosMasterOutputSchema = z.object({
  atmosMaster: z
    .string()
    .describe(
      'The Dolby Atmos master, as a data URI that must include a MIME type and use Base64 encoding. Expected format: data:<mimetype>;base64,<encoded_data>.'
    ),
  stereoDownmix: z
    .string()
    .describe(
      'The synchronized stereo downmix, as a data URI that must include a MIME type and use Base64 encoding. Expected format: data:<mimetype>;base64,<encoded_data>.'
    ),
});
export type GenerateDolbyAtmosMasterOutput = z.infer<
  typeof GenerateDolbyAtmosMasterOutputSchema
>;

export async function generateDolbyAtmosMaster(
  input: GenerateDolbyAtmosMasterInput
): Promise<GenerateDolbyAtmosMasterOutput> {
  return generateDolbyAtmosMasterFlow(input);
}

// This prompt is currently unused because the flow is mocked.
const prompt = ai.definePrompt({
  name: 'generateDolbyAtmosMasterPrompt',
  input: {schema: GenerateDolbyAtmosMasterInputSchema},
  output: {schema: GenerateDolbyAtmosMasterOutputSchema},
  prompt: `You are an expert audio engineer specializing in Dolby Atmos mastering.

You will take in a list of audio stems and a layout configuration and produce a Dolby Atmos master and synchronized stereo downmix. You will return both as base64 encoded data URIs.

Audio Stems: {{#each stemsDataUris}} {{media url=this}} {{/each}}
Layout Configuration: {{{layoutConfig}}}`,
});

const generateDolbyAtmosMasterFlow = ai.defineFlow(
  {
    name: 'generateDolbyAtmosMasterFlow',
    inputSchema: GenerateDolbyAtmosMasterInputSchema,
    outputSchema: GenerateDolbyAtmosMasterOutputSchema,
  },
  async input => {
    // Simulate a long-running mastering process
    await new Promise(resolve => setTimeout(resolve, 5000));

    // In a real scenario, this would return actual mastered files.
    // For now, we return the first stem as a placeholder for both outputs.
    return {
      atmosMaster: input.stemsDataUris[0],
      stereoDownmix: input.stemsDataUris[0],
    };
  }
);
