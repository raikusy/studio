'use server';

import {
  generateStepByStepPlan,
} from '@/ai/flows/generate-step-by-step-plan';
import {
  validateSolution,
} from '@/ai/flows/validate-solution-feedback';
import {
  generateConversationTurn,
} from '@/ai/flows/generate-conversation-turn';
import {
  GenerateConversationTurnInputSchema,
  type GenerateConversationTurnInput,
  GenerateStepByStepPlanInputSchema,
  type GenerateStepByStepPlanInput,
  ValidateSolutionInputSchema,
  type ValidateSolutionInput,
} from '@/ai/schemas';
// import { createChallenge } from './firebase/firestore';

export async function getStepByStepPlan(values: GenerateStepByStepPlanInput) {
  const validatedFields = GenerateStepByStepPlanInputSchema.safeParse(values);

  if (!validatedFields.success) {
    throw new Error(validatedFields.error.flatten().fieldErrors.problemDescription?.[0] || "Invalid input.");
  }

  try {
    const result = await generateStepByStepPlan(validatedFields.data);
    if (!result || !result.plan) {
      throw new Error("The AI could not generate a plan. Please try rephrasing your problem.");
    }

    // Since we are not creating a challenge, we can't get an ID.
    // Let's log the plan to the console to verify the AI part works.
    console.log("Generated Plan:", result.plan);
    
    // We'll return a dummy ID for now so the UI doesn't completely break.
    // The redirect will fail, but we can check the browser console and server logs.
    return { challengeId: "test-id-123" };
    
    // const challengeId = await createChallenge({
    //     problem: validatedFields.data.problemDescription,
    //     plan: result.plan
    // });
    // return { challengeId };
  } catch (error) {
    console.error("Error in getStepByStepPlan:", error);
    throw new Error("An unexpected error has occurred from the server.");
  }
}

export async function getSolutionFeedback(values: ValidateSolutionInput) {
  const validatedFields = ValidateSolutionInputSchema.safeParse(values);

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


export async function getConversationTurn(values: GenerateConversationTurnInput) {
  const validatedFields = GenerateConversationTurnInputSchema.safeParse(values);

  if (!validatedFields.success) {
    const fieldErrors = validatedFields.error.flatten().fieldErrors;
    const errorMessage = Object.values(fieldErrors).flat()[0] || "Invalid input for conversation turn.";
    throw new Error(errorMessage);
  }

  try {
    const result = await generateConversationTurn(validatedFields.data);
    if (!result || !result.response) {
      throw new Error("The AI could not generate a response.");
    }
    return result;
  } catch (error) {
    console.error("Error in getConversationTurn:", error);
    throw new Error("Failed to get conversation turn from AI.");
  }
}
