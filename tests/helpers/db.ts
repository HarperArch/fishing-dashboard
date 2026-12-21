import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/** An in-memory Postgres standing in for Neon, one per test file. */
export const db = new PGlite();

/** Replacement for the '@neondatabase/serverless' module. */
export const neonModule = {
  neon: () => async (strings: TemplateStringsArray, ...values: unknown[]) => (await db.sql(strings, ...values)).rows,
};

/**
 * Creates a table from its definition in scripts/migrate-db.mjs, so the tests
 * fail if the code and the real database setup ever disagree.
 */
export async function createTableFromMigration(name: string): Promise<void> {
  const script = readFileSync(new URL('../../scripts/migrate-db.mjs', import.meta.url), 'utf8');
  const ddl = new RegExp(`create table if not exists ${name} \\([\\s\\S]*?\\n  \\)`).exec(script)?.[0];
  if (!ddl) throw new Error(`No definition for ${name} in scripts/migrate-db.mjs`);
  await db.exec(ddl);
  await db.exec(ddl); // the real script is meant to be safe to run twice
}
