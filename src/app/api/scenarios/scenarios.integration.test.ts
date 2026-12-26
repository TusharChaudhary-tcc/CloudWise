import { randomBytes } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { NextRequest } from "next/server";
import { afterAll, describe, expect, it } from "vitest";
import { GET as listScenarios, POST as saveScenario } from "./route";
import { DELETE as deleteScenario, GET as getScenario } from "./[id]/route";
import { estimateWorkload } from "@/lib/calculations";
import { getDatabase, isDatabaseConfigured } from "@/lib/db";
import { SCENARIO_OWNER_COOKIE } from "@/lib/scenario-ownership";

const originalNodeEnvironment = process.env.NODE_ENV;
Reflect.set(process.env, "NODE_ENV", "development");
try {
  loadEnvConfig(process.cwd(), true, undefined, true);
} finally {
  if (originalNodeEnvironment === undefined) Reflect.deleteProperty(process.env, "NODE_ENV");
  else Reflect.set(process.env, "NODE_ENV", originalNodeEnvironment);
}

const runDatabaseTests = process.env.CLOUDWISE_RUN_DB_TESTS === "1" && isDatabaseConfigured();
const databaseTest = describe.skipIf(!runDatabaseTests);
const createdScenarioIds: string[] = [];

function request(
  url: string,
  method: string,
  ownerToken?: string,
  body?: unknown
): NextRequest {
  const headers = new Headers({ host: "localhost:3000" });
  if (method !== "GET") headers.set("origin", "http://localhost:3000");
  if (ownerToken) headers.set("cookie", `${SCENARIO_OWNER_COOKIE}=${ownerToken}`);
  if (body !== undefined) headers.set("content-type", "application/json");
  return new NextRequest(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const testWorkload = {
  name: `CloudWise integration test ${randomBytes(6).toString("hex")}`,
  users: 25,
  traffic: Array(24).fill(5),
  storageGB: 0,
  transferGB: 0,
  osControl: false,
  campusOnly: false,
  trafficTemplate: "Uniform Traffic",
};

afterAll(async () => {
  if (!runDatabaseTests || createdScenarioIds.length === 0) return;
  const sql = getDatabase();
  if (!sql) return;
  for (const id of createdScenarioIds) {
    await sql`DELETE FROM saved_scenarios WHERE id::text = ${id}`;
  }
});

describe("scenario route validation", () => {
  it("rejects malformed IDs before database access", async () => {
    const malformed = await getScenario(request("http://localhost:3000/api/scenarios/nope", "GET"), {
      params: Promise.resolve({ id: "nope" }),
    });
    expect(malformed.status).toBe(400);

    const malformedDelete = await deleteScenario(
      request("http://localhost:3000/api/scenarios/nope", "DELETE"),
      { params: Promise.resolve({ id: "nope" }) }
    );
    expect(malformedDelete.status).toBe(400);
  });

});

databaseTest("Neon scenario ownership and public sharing", () => {
  let ownerToken = "";
  const otherOwnerToken = randomBytes(32).toString("base64url");
  let ownerScenarioId = "";
  let legacyScenarioId = "";

  it("opens both existing saved scenario share URLs", async () => {
    const sql = getDatabase();
    if (!sql) throw new Error("Neon integration tests were enabled without database configuration.");
    const rows = await sql`
      SELECT id::text
      FROM saved_scenarios
      WHERE owner_token_hash IS NULL
      ORDER BY created_at DESC
      LIMIT 2
    `;
    expect(rows).toHaveLength(2);

    for (const row of rows) {
      const id = row.id as string;
      const response = await getScenario(
        request(`http://localhost:3000/api/scenarios/${id}`, "GET"),
        { params: Promise.resolve({ id }) }
      );
      const body = await response.json();
      expect(response.status).toBe(200);
      expect(body.scenario.id).toBe(id);
      expect(body.scenario.workload.traffic).toHaveLength(24);
      expect(body.scenario.costs).toHaveLength(5);
    }
  });

  it("saves and lists only the current browser owner's scenarios", async () => {
    const saveResponse = await saveScenario(
      request("http://localhost:3000/api/scenarios", "POST", undefined, { workload: testWorkload })
    );
    expect(saveResponse.status).toBe(201);
    const savedBody = await saveResponse.json();
    expect(typeof savedBody.id).toBe("string");
    ownerScenarioId = savedBody.id;
    createdScenarioIds.push(ownerScenarioId);

    const cookie = saveResponse.cookies.get(SCENARIO_OWNER_COOKIE);
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    ownerToken = cookie?.value ?? "";
    expect(JSON.stringify(savedBody)).not.toContain(ownerToken);

    const ownerList = await listScenarios(request("http://localhost:3000/api/scenarios", "GET", ownerToken));
    expect(ownerList.status).toBe(200);
    expect((await ownerList.json()).scenarios.map((scenario: { id: string }) => scenario.id)).toContain(ownerScenarioId);

    const otherOwnerList = await listScenarios(request("http://localhost:3000/api/scenarios", "GET", otherOwnerToken));
    expect((await otherOwnerList.json()).scenarios).toEqual([]);
  });

  it("allows public share reads but rejects cross-owner and legacy deletion", async () => {
    const sql = getDatabase();
    if (!sql) throw new Error("Neon integration tests were enabled without database configuration.");
    await sql`SELECT 1`;
    const legacyResult = estimateWorkload(testWorkload);
    const legacyRows = await sql`
      INSERT INTO saved_scenarios
        (name, workload_input, recommendation_results, cost_comparison_results, elasticity_results)
      VALUES
        (${legacyResult.workload.name}, ${JSON.stringify(legacyResult.workload)},
         ${JSON.stringify(legacyResult.recommendation)}, ${JSON.stringify(legacyResult.costs)},
         ${JSON.stringify(legacyResult.elasticity)})
      RETURNING id::text
    `;
    legacyScenarioId = legacyRows[0].id as string;
    createdScenarioIds.push(legacyScenarioId);

    const publicRead = await getScenario(
      request(`http://localhost:3000/api/scenarios/${ownerScenarioId}`, "GET"),
      { params: Promise.resolve({ id: ownerScenarioId }) }
    );
    expect(publicRead.status).toBe(200);

    const unauthorized = await deleteScenario(
      request(`http://localhost:3000/api/scenarios/${ownerScenarioId}`, "DELETE", otherOwnerToken),
      { params: Promise.resolve({ id: ownerScenarioId }) }
    );
    expect(unauthorized.status).toBe(404);

    const legacyDelete = await deleteScenario(
      request(`http://localhost:3000/api/scenarios/${legacyScenarioId}`, "DELETE", ownerToken),
      { params: Promise.resolve({ id: legacyScenarioId }) }
    );
    expect(legacyDelete.status).toBe(404);

    const legacyPublicRead = await getScenario(
      request(`http://localhost:3000/api/scenarios/${legacyScenarioId}`, "GET"),
      { params: Promise.resolve({ id: legacyScenarioId }) }
    );
    expect(legacyPublicRead.status).toBe(200);
  });

  it("deletes an owned scenario and returns 404 for the removed share URL", async () => {
    const deleted = await deleteScenario(
      request(`http://localhost:3000/api/scenarios/${ownerScenarioId}`, "DELETE", ownerToken),
      { params: Promise.resolve({ id: ownerScenarioId }) }
    );
    expect(deleted.status).toBe(204);

    const missing = await getScenario(
      request(`http://localhost:3000/api/scenarios/${ownerScenarioId}`, "GET"),
      { params: Promise.resolve({ id: ownerScenarioId }) }
    );
    expect(missing.status).toBe(404);
  });
});
