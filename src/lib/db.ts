import "server-only";
import { neon } from "@neondatabase/serverless";

function databaseUrl(): string | null {
  return process.env.NEON_DATABASE_URL?.trim()
    || process.env.DATABASE_URL?.trim()
    || null;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("NEON_DATABASE_URL or DATABASE_URL is not configured.");
    this.name = "DatabaseNotConfiguredError";
  }
}

export function isDatabaseConfigured(): boolean {
  return databaseUrl() !== null;
}

export function getSafeDatabaseErrorCode(error: unknown): string | null {
  const directCode = readErrorCode(error);
  if (directCode) return directCode;
  if (typeof error === "object" && error !== null && "cause" in error) {
    return readErrorCode(error.cause);
  }
  return null;
}

export function getDatabase() {
  const url = databaseUrl();
  if (!url) return null;
  return neon(url);
}

export async function ensureScenarioTable() {
  const sql = getDatabase();
  if (!sql) throw new DatabaseNotConfiguredError();
  await sql`
    CREATE TABLE IF NOT EXISTS saved_scenarios (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      workload_input JSONB NOT NULL,
      recommendation_results JSONB NOT NULL,
      cost_comparison_results JSONB NOT NULL,
      elasticity_results JSONB NOT NULL,
      owner_token_hash TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE saved_scenarios ADD COLUMN IF NOT EXISTS owner_token_hash TEXT`;
  await sql`CREATE INDEX IF NOT EXISTS saved_scenarios_owner_created_idx ON saved_scenarios (owner_token_hash, created_at DESC)`;
  return sql;
}

function readErrorCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("code" in error)) return null;
  const code = error.code;
  return typeof code === "string" && /^[A-Z0-9_]{1,64}$/.test(code) ? code : null;
}
