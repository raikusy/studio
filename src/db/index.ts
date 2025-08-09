import { drizzle } from 'drizzle-orm/node-postgres';

import * as challengeSchema from './schema';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set');
}

export const db = drizzle(databaseUrl, {
  schema: { ...challengeSchema },
});

export type DbClient = typeof db;
