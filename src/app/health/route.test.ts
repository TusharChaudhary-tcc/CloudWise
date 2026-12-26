import { afterEach, describe, expect, it } from "vitest";
import { GET } from "./route";

const previousRollNumber = process.env.STUDENT_ROLL_NUMBER;
const previousCommit = process.env.GITHUB_COMMIT;

afterEach(() => {
  if (previousRollNumber === undefined) delete process.env.STUDENT_ROLL_NUMBER;
  else process.env.STUDENT_ROLL_NUMBER = previousRollNumber;
  if (previousCommit === undefined) delete process.env.GITHUB_COMMIT;
  else process.env.GITHUB_COMMIT = previousCommit;
});

describe("GET /health", () => {
  it("reports missing submission metadata rather than returning placeholders as success", async () => {
    delete process.env.STUDENT_ROLL_NUMBER;
    delete process.env.GITHUB_COMMIT;
    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toMatchObject({ roll_no: null, problem: 2, commit: null });
    expect(body.error).toContain("STUDENT_ROLL_NUMBER");
    expect(body.error).toContain("GITHUB_COMMIT");
  });

  it("returns configured roll number, problem number, and commit", async () => {
    process.env.STUDENT_ROLL_NUMBER = "test-roll";
    process.env.GITHUB_COMMIT = "test-commit";
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      roll_no: "test-roll",
      problem: 2,
      commit: "test-commit",
    });
  });
});
