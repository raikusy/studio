'use server';

/**
 * @fileOverview Generates a single turn in the AI conversation.
 *
 * - generateConversationTurn - A function that generates a response for an AI agent.
 */

import {ai} from '@/ai/genkit';
import {
  GenerateConversationTurnInputSchema,
  type GenerateConversationTurnInput,
  GenerateConversationTurnOutputSchema,
  type GenerateConversationTurnOutput,
} from '@/ai/schemas';
// import { addConversationTurn } from '@/lib/firebase/firestore';

export async function generateConversationTurn(
  input: GenerateConversationTurnInput
): Promise<GenerateConversationTurnOutput> {
  return generateConversationTurnFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateConversationTurnPrompt',
  input: {schema: GenerateConversationTurnInputSchema},
  output: {schema: GenerateConversationTurnOutputSchema},
  prompt: `You are participating in a collaborative problem-solving session between two AI agents: "Analyst AI" and "Engineer AI".
Your current role is: {{{currentSpeaker}}}.

The overall problem is: {{{problemDescription}}}

The step-by-step plan to solve it is:
{{#each plan}}
- {{{this}}}
{{/each}}

The conversation is currently focused on this step: "{{{currentStep}}}"

Here is the conversation history so far:
{{#each conversationHistory}}
{{this}}
{{/each}}

As the **{{{currentSpeaker}}}**, generate a concise, relevant, and helpful response to continue the discussion on the current step.

- **Analyst AI** should focus on defining requirements, breaking down the problem, identifying potential issues, and ensuring the solution aligns with the guiding principles.
- **Engineer AI** should focus on proposing concrete technical solutions, implementation details, and building upon the analyst's requirements.

Do not repeat previous points. Your response should directly address the current step and move the conversation forward. Generate only your response.
`,
});

const generateConversationTurnFlow = ai.defineFlow(
  {
    name: 'generateConversationTurnFlow',
    inputSchema: GenerateConversationTurnInputSchema,
    outputSchema: GenerateConversationTurnOutputSchema,
  },
  async (input) => {
    const {output} = await ai.generate({
        prompt: prompt.prompt,
        model: 'googleai/gemini-2.0-flash',
        input,
        output: { schema: prompt.output.schema },
      });
    if (!output) {
      throw new Error("Failed to generate a response from the AI.");
    }

    // await addConversationTurn(input.challengeId, {
    //   sender: input.currentSpeaker,
    //   content: output.response,
    // });
    
    return output;
  }
);
