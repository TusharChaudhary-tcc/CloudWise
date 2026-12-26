import { NextResponse } from "next/server";

export async function GET() {
  const rollNumber = process.env.STUDENT_ROLL_NUMBER?.trim();
  const commit = process.env.GITHUB_COMMIT?.trim();
  const missing = [
    !rollNumber && "STUDENT_ROLL_NUMBER",
    !commit && "GITHUB_COMMIT",
  ].filter(Boolean);

  if (missing.length > 0) {
    return NextResponse.json({
      roll_no: rollNumber || null,
      problem: 2,
      commit: commit || null,
      error: `Missing required deployment metadata: ${missing.join(", ")}.`,
    }, { status: 503 });
  }

  return NextResponse.json({
    roll_no: rollNumber,
    problem: 2,
    commit,
  });
}
