import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const databaseMocks = vi.hoisted(() => ({
  ensureScenarioTable: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  ensureScenarioTable: databaseMocks.ensureScenarioTable,
  getSafeDatabaseErrorCode: () => "42703",
  isDatabaseConfigured: () => true,
}));

import { GET as listScenarios, POST as saveScenario } from "./route";
import { GET as getScenario } from "./[id]/route";

const scenarioId = "df35dbab-1613-43b7-9b9b-1151996d9113";
const databaseError = Object.assign(new Error("Private database connection details must not be returned."), {
  code: "42703",
});

function request(url: string, method = "GET", body?: unknown): NextRequest {
  return new NextRequest(url, {
    method,
    headers: {
      origin: "http://localhost:3000",
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

beforeEach(() => {
  databaseMocks.ensureScenarioTable.mockRejectedValue(databaseError);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("scenario database error responses", () => {
  it("keeps database details out of listing responses and logs", async () => {
    const response = await listScenarios(request("http://localhost:3000/api/scenarios"));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body).toEqual({ error: "Could not load saved scenarios." });
    const log = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(log).toContain("42703");
    expect(log).not.toContain(databaseError.message);
  });

  it("keeps database details out of save responses and logs", async () => {
    const response = await saveScenario(request("http://localhost:3000/api/scenarios", "POST", {
      workload: {
        name: "Test",
        users: 1,
        traffic: Array(24).fill(0),
        storageGB: 0,
        transferGB: 0,
        osControl: false,
        campusOnly: false,
      },
    }));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Could not save the scenario." });
    const log = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(log).toContain("42703");
    expect(log).not.toContain(databaseError.message);
  });

  it("keeps database details out of public retrieval responses and logs", async () => {
    const response = await getScenario(
      request(`http://localhost:3000/api/scenarios/${scenarioId}`),
      { params: Promise.resolve({ id: scenarioId }) }
    );

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Could not load the scenario." });
    const log = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(log).toContain("42703");
    expect(log).not.toContain(databaseError.message);
  });
});
