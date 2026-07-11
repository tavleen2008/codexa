/**
 * drizzle.config.ts — drizzle-kit CLI configuration
 *
 * Used exclusively by the drizzle-kit CLI (generate, push, studio…).
 * It is NOT imported at runtime by the Electron process.
 *
 * Commands (run from apps/desktop/):
 *
 *   pnpm drizzle-kit generate   — diff schema vs migrations, write new SQL file
 *   pnpm drizzle-kit migrate    — apply pending SQL files to the target DB
 *   pnpm drizzle-kit studio     — open the Drizzle visual browser
 */

import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  // Path to the Drizzle schema file (relative to this config file).
  schema: './src/database/schema.ts',

  // Directory where drizzle-kit will write / read SQL migration files.
  // Matches the folder imported by migrate.ts at runtime.
  out: './src/database/migrations',

  // Target database dialect.
  dialect: 'sqlite',

  // Used by `drizzle-kit migrate` and `drizzle-kit studio` for a local dev DB.
  // The Electron app manages its own DB path via app.getPath('userData') at runtime.
  dbCredentials: {
    url: './codexa.dev.db',
  },
});
