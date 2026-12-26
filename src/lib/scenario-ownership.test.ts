import { describe, expect, it } from "vitest";
import { isSameOriginMutation } from "./scenario-ownership";

describe("isSameOriginMutation", () => {
  it("accepts the public origin forwarded to an internal Next.js request", () => {
    const request = new Request("http://next-internal:3000/api/scenarios", {
      method: "POST",
      headers: {
        origin: "https://cloudwise.example",
        host: "next-internal:3000",
        "x-forwarded-host": "cloudwise.example",
        "x-forwarded-proto": "https",
      },
    });

    expect(isSameOriginMutation(request)).toBe(true);
  });

  it("uses the incoming host when Next.js rewrites the request URL", () => {
    const request = new Request("http://next-internal:3000/api/scenarios", {
      method: "POST",
      headers: {
        origin: "http://127.0.0.1:3170",
        host: "127.0.0.1:3170",
      },
    });

    expect(isSameOriginMutation(request)).toBe(true);
  });

  it("rejects a different origin and malformed origin values", () => {
    const crossOrigin = new Request("https://cloudwise.example/api/scenarios", {
      method: "POST",
      headers: { origin: "https://attacker.example", host: "cloudwise.example" },
    });
    const malformed = new Request("https://cloudwise.example/api/scenarios", {
      method: "POST",
      headers: { origin: "null", host: "cloudwise.example" },
    });

    expect(isSameOriginMutation(crossOrigin)).toBe(false);
    expect(isSameOriginMutation(malformed)).toBe(false);
  });

  it("allows requests that omit Origin for non-browser API clients", () => {
    const request = new Request("https://cloudwise.example/api/scenarios", { method: "POST" });
    expect(isSameOriginMutation(request)).toBe(true);
  });
});
