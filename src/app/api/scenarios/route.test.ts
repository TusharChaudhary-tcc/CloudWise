import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";
import { DELETE } from "./[id]/route";

afterEach(() => {
  vi.unstubAllEnvs();
});

function apiRequest(path: string, method = "GET", body?: string, origin = "http://localhost:3000"): NextRequest {
  const headers = new Headers({ origin });
  if (body !== undefined) headers.set("content-type", "application/json");
  return new NextRequest(`http://localhost:3000${path}`, {
    method,
    headers,
    body,
  });
}

describe("scenario route boundary errors", () => {
  it("returns explicit missing-configuration responses without calling the database", async () => {
    vi.stubEnv("NEON_DATABASE_URL", "");
    vi.stubEnv("DATABASE_URL", "");

    const list = await GET(apiRequest("/api/scenarios"));
    const save = await POST(apiRequest("/api/scenarios", "POST", JSON.stringify({
      name: "Valid workload",
      users: 1,
      traffic: Array(24).fill(0),
      storageGB: 0,
      transferGB: 0,
      osControl: false,
      campusOnly: false,
    })));

    expect(list.status).toBe(503);
    expect((await list.json()).error).toContain("database configuration");
    expect(save.status).toBe(503);
  });

  it("returns explicit JSON, validation, and same-origin errors", async () => {
    const malformed = await POST(apiRequest("/api/scenarios", "POST", "{"));
    const invalid = await POST(apiRequest("/api/scenarios", "POST", JSON.stringify({ workload: { users: "" } })));
    const crossOrigin = await POST(apiRequest("/api/scenarios", "POST", "{}", "https://attacker.example"));

    expect(malformed.status).toBe(400);
    expect(invalid.status).toBe(422);
    expect(crossOrigin.status).toBe(403);
  });

  it("rejects ownerless deletion and malformed IDs before database access", async () => {
    const ownerless = await DELETE(apiRequest("/api/scenarios/df35dbab-1613-43b7-9b9b-1151996d9113", "DELETE"), {
      params: Promise.resolve({ id: "df35dbab-1613-43b7-9b9b-1151996d9113" }),
    });
    const malformed = await DELETE(apiRequest("/api/scenarios/not-a-uuid", "DELETE"), {
      params: Promise.resolve({ id: "not-a-uuid" }),
    });

    expect(ownerless.status).toBe(401);
    expect(malformed.status).toBe(400);
  });
});
