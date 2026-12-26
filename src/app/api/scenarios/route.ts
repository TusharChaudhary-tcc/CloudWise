import { NextResponse, type NextRequest } from "next/server";
import { ensureScenarioTable, getSafeDatabaseErrorCode, isDatabaseConfigured } from "@/lib/db";
import { estimateWorkload, validateWorkload, WorkloadValidationError } from "@/lib/calculations";
import {
  isSameOriginMutation,
  resolveScenarioOwner,
  setScenarioOwnerCookie,
} from "@/lib/scenario-ownership";
import { SavedScenario, WorkloadInput } from "@/lib/types";

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Saved scenarios require database configuration." }, { status: 503 });
  }

  const owner = resolveScenarioOwner(request);
  try {
    const sql = await ensureScenarioTable();
    const rows = await sql`
      SELECT id::text, name, workload_input, recommendation_results,
             cost_comparison_results, elasticity_results, created_at
      FROM saved_scenarios
      WHERE owner_token_hash = ${owner.hash}
      ORDER BY created_at DESC
    `;
    const scenarios: SavedScenario[] = rows.map((row) => ({
      id: row.id as string,
      name: row.name as string,
      workload: row.workload_input as SavedScenario["workload"],
      recommendation: row.recommendation_results as SavedScenario["recommendation"],
      costs: row.cost_comparison_results as SavedScenario["costs"],
      elasticity: row.elasticity_results as SavedScenario["elasticity"],
      createdAt: row.created_at as unknown as string,
    }));
    const response = NextResponse.json({ scenarios });
    response.headers.set("Cache-Control", "private, no-store");
    return setScenarioOwnerCookie(response, owner);
  } catch (error) {
    console.error("Scenario listing failed.", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: getSafeDatabaseErrorCode(error),
    });
    return NextResponse.json({ error: "Could not load saved scenarios." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Cross-origin scenario requests are not allowed." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const workloadInput = body && typeof body === "object" && !Array.isArray(body) && "workload" in body
    ? body.workload
    : body;
  let workload: WorkloadInput;
  try {
    workload = validateWorkload(workloadInput);
  } catch (error) {
    if (error instanceof WorkloadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    console.error("Scenario input validation failed unexpectedly.", error instanceof Error ? error.name : "Unknown error.");
    return NextResponse.json({ error: "Could not validate the scenario." }, { status: 500 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Saving scenarios requires database configuration." }, { status: 503 });
  }

  const owner = resolveScenarioOwner(request);
  try {
    const result = estimateWorkload(workload);
    const sql = await ensureScenarioTable();
    const rows = await sql`
      INSERT INTO saved_scenarios
        (name, workload_input, recommendation_results, cost_comparison_results, elasticity_results, owner_token_hash)
      VALUES
        (${result.workload.name}, ${JSON.stringify(result.workload)},
         ${JSON.stringify(result.recommendation)}, ${JSON.stringify(result.costs)},
         ${JSON.stringify(result.elasticity)}, ${owner.hash})
      RETURNING id::text
    `;
    if (!rows[0]?.id) throw new Error("The database did not return the saved scenario identifier.");

    const response = NextResponse.json({ id: rows[0].id as string }, { status: 201 });
    return setScenarioOwnerCookie(response, owner);
  } catch (error) {
    console.error("Scenario save failed.", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: getSafeDatabaseErrorCode(error),
    });
    return NextResponse.json({ error: "Could not save the scenario." }, { status: 500 });
  }
}
