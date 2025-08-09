import { db } from '@/db';
import { challenges, conversationTurns } from '@/db/schema/challenge';
import { desc, eq } from 'drizzle-orm';
import type { ConversationTurn } from '@/lib/types';

type CreateChallengeInput = {
  problem: string;
  plan: string[];
};

export async function createChallenge({ problem, plan }: CreateChallengeInput): Promise<string> {
  const id = crypto.randomUUID();
  await db.insert(challenges).values({ id, problem, plan });
  return id;
}

export async function addConversationTurn(
  challengeId: string,
  turn: ConversationTurn,
): Promise<void> {
  await db.insert(conversationTurns).values({
    challengeId,
    sender: turn.sender,
    content: turn.content,
  });
}

export async function updateChallenge(
  challengeId: string,
  data: { finalSolution?: string; feedback?: string },
): Promise<void> {
  await db
    .update(challenges)
    .set({
      finalSolution: data.finalSolution,
      feedback: data.feedback,
    })
    .where(eq(challenges.id, challengeId));
}

export async function getChallengeById(challengeId: string) {
  const rows = await db
    .select()
    .from(challenges)
    .where(eq(challenges.id, challengeId));

  const challenge = rows[0];
  if (!challenge) return null;

  const convo = await db
    .select({ sender: conversationTurns.sender, content: conversationTurns.content, createdAt: conversationTurns.createdAt })
    .from(conversationTurns)
    .where(eq(conversationTurns.challengeId, challengeId))
    .orderBy(conversationTurns.createdAt);

  return {
    id: challenge.id,
    problem: challenge.problem,
    plan: challenge.plan,
    conversation: convo.map(c => ({ sender: c.sender, content: c.content })),
    finalSolution: challenge.finalSolution ?? null,
    feedback: challenge.feedback ?? null,
    createdAt: challenge.createdAt as unknown as Date,
  };
}

export async function listChallenges() {
  const rows = await db
    .select()
    .from(challenges)
    .orderBy(desc(challenges.createdAt));

  return rows.map((c) => ({
    id: c.id,
    problem: c.problem,
    plan: c.plan,
    conversation: [],
    finalSolution: c.finalSolution ?? null,
    feedback: c.feedback ?? null,
    createdAt: c.createdAt as unknown as Date,
  }));
}


