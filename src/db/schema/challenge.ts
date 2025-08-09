import { pgTable, text, timestamp, pgEnum, integer } from 'drizzle-orm/pg-core';

export const conversationSender = pgEnum('conversation_sender', ['Analyst AI', 'Engineer AI']);

export const challenges = pgTable('challenges', {
  id: text('id').primaryKey(),
  problem: text('problem').notNull(),
  // Stored as a Postgres text[]
  plan: text('plan').array().$type<string[]>().notNull(),
  finalSolution: text('final_solution'),
  feedback: text('feedback'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const conversationTurns = pgTable('conversation_turns', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  challengeId: text('challenge_id').notNull().references(() => challenges.id, { onDelete: 'cascade' }),
  sender: conversationSender('sender').notNull(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});


