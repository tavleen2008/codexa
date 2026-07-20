import { db } from '../database/db.js';
import { parserCache, NewParserCache } from '../database/schema.js';
import { eq } from 'drizzle-orm';

export async function getParserCache(hash: string) {
  const result = await db.query.parserCache.findFirst({
    where: eq(parserCache.hash, hash)
  });
  return result || null;
}

export async function setParserCache(input: NewParserCache) {
  await db.insert(parserCache).values(input).onConflictDoUpdate({
    target: parserCache.hash,
    set: {
      parserVersion: input.parserVersion,
      parsedJson: input.parsedJson,
      createdAt: new Date(),
    }
  });
  return input;
}
