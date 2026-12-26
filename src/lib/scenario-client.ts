import { validateWorkload } from "@/lib/calculations";
import { WorkloadInput } from "@/lib/types";

export async function saveWorkloadScenario(input: WorkloadInput): Promise<string> {
  const workload = validateWorkload(input);
  const response = await fetch("/api/scenarios", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ workload }),
  });
  const data: unknown = await response.json();
  if (!response.ok) {
    const message = data && typeof data === "object" && "error" in data && typeof data.error === "string"
      ? data.error
      : "Could not save scenario.";
    throw new Error(message);
  }
  if (!data || typeof data !== "object" || !("id" in data) || typeof data.id !== "string") {
    throw new Error("The scenario was saved, but the API did not return its identifier.");
  }
  return data.id;
}
