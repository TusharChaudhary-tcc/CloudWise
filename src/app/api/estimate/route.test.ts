import { describe, expect, it } from "vitest";
import { POST } from "./route";

describe("POST /api/estimate", () => {
  it.each([
    ["empty users", { users: "" }],
    ["whitespace storage", { storageGB: "  " }],
    ["empty transfer", { transferGB: "" }],
    ["blank hourly RPS", { traffic: ["", ...Array(23).fill(0)] }],
    ["negative traffic", { traffic: [-1, ...Array(23).fill(0)] }],
    ["wrong traffic length", { traffic: Array(23).fill(0) }],
  ])("rejects %s with a validation response", async (_name, override) => {
    const valid = {
      name: "Test",
      users: 10,
      traffic: Array(24).fill(0),
      storageGB: 0,
      transferGB: 0,
      osControl: false,
      campusOnly: false,
    };
    const request = new Request("http://localhost/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...valid, ...override }),
    });

    const response = await POST(request);
    expect(response.status).toBe(422);
    expect(await response.json()).toHaveProperty("error");
  });

  it("rejects malformed JSON with a client error", async () => {
    const request = new Request("http://localhost/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it("returns the complete cost and elasticity response for valid input", async () => {
    const request = new Request("http://localhost/api/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test",
        users: 10,
        traffic: Array(24).fill(10),
        storageGB: 1,
        transferGB: 2,
        osControl: false,
        campusOnly: false,
      }),
    });
    const response = await POST(request);
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.costs).toHaveLength(5);
    expect(result.elasticity.hourly).toHaveLength(24);
    expect(result.recommendation.reasons).toHaveLength(2);
  });
});
