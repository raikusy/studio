'use server';
/**
 * @fileOverview Generates a step-by-step plan for solving a given problem using AI.
 *
 * - generateStepByStepPlan - A function that generates the step-by-step plan.
 */

import {ai} from '@/ai/genkit';
import {
  GenerateStepByStepPlanInputSchema,
  type GenerateStepByStepPlanInput,
  GenerateStepByStepPlanOutputSchema,
} from '@/ai/schemas';
import { createChallenge } from '@/lib/firebase/firestore';
import { z } from 'zod';

const prompt = ai.definePrompt({
  name: 'generateStepByStepPlanPrompt',
  input: {schema: GenerateStepByStepPlanInputSchema},
  output: {schema: GenerateStepByStepPlanOutputSchema},
  prompt: `You are an expert problem solver. Your job is to generate a step-by-step plan to solve the problem described by the user.

Problem Description: {{{problemDescription}}}

Step-by-step plan:`,
});

export const generateStepByStepPlanFlow = ai.defineFlow(
  {
    name: 'generateStepByStepPlanFlow',
    inputSchema: GenerateStepByStepPlanInputSchema,
    outputSchema: GenerateStepByStepPlanOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    if (!output?.plan) {
        throw new Error("Failed to generate a plan.");
    }
    return { plan: output.plan };
  }
);

export async function generateStepByStepPlan(
  input: GenerateStepByStepPlanInput
) {
  const result = await generateStepByStepPlanFlow(input);
  const challengeId = await createChallenge({
    problem: input.problemDescription,
    plan: result.plan
  });
  return { challengeId };
}
