'use server';
/**
 * @fileOverview Generates a step-by-step plan for solving a given problem using AI.
 *
 * - generateStepByStepPlan - A function that generates the step-by-step plan.
 * - GenerateStepByStepPlanInput - The input type for the generateStepByStepPlan function.
 * - GenerateStepByStepPlanOutput - The return type for the generateStepByStepPlan function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateStepByStepPlanInputSchema = z.object({
  problemDescription: z.string().describe('The description of the problem to solve.'),
});
export type GenerateStepByStepPlanInput = z.infer<typeof GenerateStepByStepPlanInputSchema>;

const GenerateStepByStepPlanOutputSchema = z.object({
  plan: z.array(z.string()).describe('An array of steps to solve the problem.'),
});
export type GenerateStepByStepPlanOutput = z.infer<typeof GenerateStepByStepPlanOutputSchema>;

export async function generateStepByStepPlan(
  input: GenerateStepByStepPlanInput
): Promise<GenerateStepByStepPlanOutput> {
  return generateStepByStepPlanFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateStepByStepPlanPrompt',
  input: {schema: GenerateStepByStepPlanInputSchema},
  output: {schema: GenerateStepByStepPlanOutputSchema},
  prompt: `You are an expert problem solver. Your job is to generate a step-by-step plan to solve the problem described by the user.

Problem Description: {{{problemDescription}}}

Step-by-step plan:`,
});

const generateStepByStepPlanFlow = ai.defineFlow(
  {
    name: 'generateStepByStepPlanFlow',
    inputSchema: GenerateStepByStepPlanInputSchema,
    outputSchema: GenerateStepByStepPlanOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
