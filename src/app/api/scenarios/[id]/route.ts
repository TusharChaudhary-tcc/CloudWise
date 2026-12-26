import { NextResponse, type NextRequest } from "next/server";
import { ensureScenarioTable, getSafeDatabaseErrorCode, isDatabaseConfigured } from "@/lib/db";
import {
  getScenarioOwnerHash,
  isSameOriginMutation,
  isValidScenarioId,
} from "@/lib/scenario-ownership";
import { SavedScenario } from "@/lib/types";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isValidScenarioId(id)) {
    return NextResponse.json({ error: "Invalid scenario ID." }, { status: 400 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Scenario retrieval requires database configuration." }, { status: 503 });
  }

  try {
    const sql = await ensureScenarioTable();
    const rows = await sql`
      SELECT id::text, name, workload_input, recommendation_results,
             cost_comparison_results, elasticity_results, created_at
      FROM saved_scenarios
      WHERE id::text = ${id}
      LIMIT 1
    `;
    if (rows.length === 0) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }

    const row = rows[0];
    const scenario: SavedScenario = {
      id: row.id as string,
      name: row.name as string,
      workload: row.workload_input as SavedScenario["workload"],
      recommendation: row.recommendation_results as SavedScenario["recommendation"],
      costs: row.cost_comparison_results as SavedScenario["costs"],
      elasticity: row.elasticity_results as SavedScenario["elasticity"],
      createdAt: row.created_at as unknown as string,
    };
    const response = NextResponse.json({ scenario });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch (error) {
    console.error("Scenario retrieval failed.", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: getSafeDatabaseErrorCode(error),
    });
    return NextResponse.json({ error: "Could not load the scenario." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isValidScenarioId(id)) {
    return NextResponse.json({ error: "Invalid scenario ID." }, { status: 400 });
  }
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Cross-origin scenario requests are not allowed." }, { status: 403 });
  }

  const ownerHash = getScenarioOwnerHash(request);
  if (!ownerHash) {
    return NextResponse.json({ error: "Scenario ownership is required." }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Scenario deletion requires database configuration." }, { status: 503 });
  }

  try {
    const sql = await ensureScenarioTable();
    const rows = await sql`
      DELETE FROM saved_scenarios
      WHERE id::text = ${id}
        AND owner_token_hash = ${ownerHash}
      RETURNING id::text
    `;
    if (rows.length === 0) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Scenario deletion failed.", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: getSafeDatabaseErrorCode(error),
    });
    return NextResponse.json({ error: "Could not delete the scenario." }, { status: 500 });
  }
}
