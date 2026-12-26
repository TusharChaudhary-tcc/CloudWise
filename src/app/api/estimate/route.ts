import { NextResponse } from "next/server";
import { estimateWorkload, WorkloadValidationError } from "@/lib/calculations";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  try {
    return NextResponse.json(estimateWorkload(body));
  } catch (error) {
    if (error instanceof WorkloadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    console.error("Estimate calculation failed.", error);
    return NextResponse.json({ error: "Could not calculate the estimate." }, { status: 500 });
  }
}
