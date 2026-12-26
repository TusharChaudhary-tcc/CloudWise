import "server-only";

import { createHash, randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

export const SCENARIO_OWNER_COOKIE = "cloudwise_owner";

const ownerTokenPattern = /^[A-Za-z0-9_-]{43}$/;
const scenarioIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ScenarioOwner {
  hash: string;
  token: string;
  needsCookie: boolean;
}

export function isValidScenarioId(value: string): boolean {
  return scenarioIdPattern.test(value);
}

export function getScenarioOwnerHash(request: NextRequest): string | null {
  const token = request.cookies.get(SCENARIO_OWNER_COOKIE)?.value;
  if (!token || !ownerTokenPattern.test(token)) return null;
  return hashOwnerToken(token);
}

export function resolveScenarioOwner(request: NextRequest): ScenarioOwner {
  const existingToken = request.cookies.get(SCENARIO_OWNER_COOKIE)?.value;
  const token = existingToken && ownerTokenPattern.test(existingToken)
    ? existingToken
    : randomBytes(32).toString("base64url");

  return {
    hash: hashOwnerToken(token),
    token,
    needsCookie: token !== existingToken,
  };
}

export function setScenarioOwnerCookie<T extends NextResponse>(response: T, owner: ScenarioOwner): T {
  if (owner.needsCookie) {
    response.cookies.set(SCENARIO_OWNER_COOKIE, owner.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}

export function isSameOriginMutation(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    const requestUrl = new URL(request.url);
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0].trim();
    const host = forwardedHost || request.headers.get("host")?.trim() || requestUrl.host;
    const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim().toLowerCase();
    const protocol = forwardedProtocol || requestUrl.protocol.slice(0, -1);
    if (!host || !["http", "https"].includes(protocol)) return false;

    const expectedOrigin = new URL(`${protocol}://${host}`).origin;
    return new URL(origin).origin === expectedOrigin;
  } catch {
    return false;
  }
}

function hashOwnerToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
