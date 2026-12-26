CREATE TABLE IF NOT EXISTS saved_scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  workload_input JSONB NOT NULL,
  recommendation_results JSONB NOT NULL,
  cost_comparison_results JSONB NOT NULL,
  elasticity_results JSONB NOT NULL,
  owner_token_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE saved_scenarios
  ADD COLUMN IF NOT EXISTS owner_token_hash TEXT;

CREATE INDEX IF NOT EXISTS saved_scenarios_owner_created_idx
  ON saved_scenarios (owner_token_hash, created_at DESC);
