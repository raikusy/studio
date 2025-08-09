'use server';

import { generateStepByStepPlan, GenerateStepByStepPlanInput } from '@/ai/flows/generate-step-by-step-plan';
import { validateSolution, ValidateSolutionInput } from '@/ai/flows/validate-solution-feedback';
import { z } from 'zod';

const planSchema = z.object({
  problemDescription: z.string().min(10, "Problem description must be at least 10 characters long."),
});

export async function getStepByStepPlan(values: GenerateStepByStepPlanInput) {
  const validatedFields = planSchema.safeParse(values);

  if (!validatedFields.success) {
    throw new Error(validatedFields.error.flatten().fieldErrors.problemDescription?.[0] || "Invalid input.");
  }

  try {
    const result = await generateStepByStepPlan(validatedFields.data);
    if (!result || !result.plan || result.plan.length === 0) {
      throw new Error("The AI could not generate a plan. Please try rephrasing your problem.");
    }
    return result;
  } catch (error) {
    console.error("Error in getStepByStepPlan:", error);
    throw new Error("Failed to generate a step-by-step plan from AI.");
  }
}

const validationSchema = z.object({
  finalSolution: z.string(),
  problemDescription: z.string(),
  stepByStepPlan: z.array(z.string()),
});

export async function getSolutionFeedback(values: ValidateSolutionInput) {
  const validatedFields = validationSchema.safeParse(values);

  if (!validatedFields.success) {
    throw new Error("Invalid input for validation.");
  }
  
  try {
    const result = await validateSolution(validatedFields.data);
     if (!result || !result.feedback) {
      throw new Error("The AI could not provide feedback. Please try again.");
    }
    return result;
  } catch (error) {
    console.error("Error in getSolutionFeedback:", error);
    throw new Error("Failed to get solution feedback from AI.");
  }
}
