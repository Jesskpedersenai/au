// src/ai/flows/auto-segue-points.ts
'use server';
/**
 * @fileOverview An AI agent that automatically detects optimal segue points in audio files.
 *
 * - detectSeguePoints - A function that handles the detection of segue points.
 * - DetectSeguePointsInput - The input type for the detectSeguePoints function.
 * - DetectSeguePointsOutput - The return type for the detectSeguePoints function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DetectSeguePointsInputSchema = z.object({
  audioDataUri: z
    .string()
    .describe(
      "An audio file, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type DetectSeguePointsInput = z.infer<typeof DetectSeguePointsInputSchema>;

const DetectSeguePointsOutputSchema = z.object({
  introStart: z.number().describe('The start time of the intro in seconds.'),
  introEnd: z.number().describe('The end time of the intro in seconds.'),
  outroStart: z.number().describe('The start time of the outro in seconds.'),
  outroEnd: z.number().describe('The end time of the outro in seconds.'),
});
export type DetectSeguePointsOutput = z.infer<typeof DetectSeguePointsOutputSchema>;

export async function detectSeguePoints(input: DetectSeguePointsInput): Promise<DetectSeguePointsOutput> {
  return detectSeguePointsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'detectSeguePointsPrompt',
  input: {schema: DetectSeguePointsInputSchema},
  output: {schema: DetectSeguePointsOutputSchema},
  prompt: `You are an AI expert in analyzing audio files for radio broadcasting.

You will analyze the given audio file and detect optimal segue points for smooth transitions.

Analyze the following audio file to find the intro start, intro end, outro start, and outro end, in seconds:

Audio: {{media url=audioDataUri}}

Ensure that the output is accurate and precise, providing the best possible points for seamless transitions.`,
});

const detectSeguePointsFlow = ai.defineFlow(
  {
    name: 'detectSeguePointsFlow',
    inputSchema: DetectSeguePointsInputSchema,
    outputSchema: DetectSeguePointsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
