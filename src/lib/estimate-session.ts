import { validateWorkload } from "@/lib/calculations";
import { EstimateResult, WorkloadInput } from "@/lib/types";

const ESTIMATE_SESSION_KEY = "cloudwise-estimate-session-v1";

export interface EstimateSession {
  workload: WorkloadInput;
  result: EstimateResult;
  isDemo: boolean;
}

export function isEstimateResult(value: unknown): value is EstimateResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Record<string, unknown>;
  const recommendation = result.recommendation;
  const elasticity = result.elasticity;
  const costs = result.costs;
  if (!recommendation || typeof recommendation !== "object" || !elasticity || typeof elasticity !== "object" || !Array.isArray(costs)) return false;
  const recommendationData = recommendation as Record<string, unknown>;
  const elasticityData = elasticity as Record<string, unknown>;
  const hourly = elasticityData.hourly;
  const isRecord = (entry: unknown): entry is Record<string, unknown> => Boolean(entry && typeof entry === "object");
  const validCosts = costs.every((entry) => {
    if (!isRecord(entry)) return false;
    return typeof entry.option === "string"
      && typeof entry.compute === "number"
      && typeof entry.storage === "number"
      && typeof entry.transfer === "number"
      && typeof entry.total === "number"
      && typeof entry.formula === "string"
      && typeof entry.assumption === "string";
  });
  const validHours = Array.isArray(hourly) && hourly.length === 24 && hourly.every((entry) => {
    if (!isRecord(entry)) return false;
    return typeof entry.hour === "number"
      && typeof entry.traffic === "number"
      && typeof entry.needed === "number"
      && typeof entry.available === "number"
      && typeof entry.breached === "boolean";
  });
  return Array.isArray(recommendationData.reasons)
    && recommendationData.reasons.length >= 2
    && recommendationData.reasons.every((reason) => typeof reason === "string")
    && ["IaaS", "PaaS", "SaaS"].includes(String(recommendationData.serviceModel))
    && ["Public Cloud", "Private Cloud", "Hybrid Cloud"].includes(String(recommendationData.deploymentModel))
    && costs.length === 5
    && validCosts
    && validHours
    && Array.isArray(elasticityData.slaBreachHours)
    && typeof elasticityData.fixedInstances === "number"
    && typeof elasticityData.wastePercentage === "number"
    && typeof elasticityData.moneySaved === "number"
    && typeof elasticityData.autoscalingCost24h === "number"
    && typeof elasticityData.fixedCost24h === "number"
    && typeof result.calculatedPeakRps === "number"
    && isRecord(result.additionalCost)
    && typeof result.additionalCost.storage === "number"
    && typeof result.additionalCost.transfer === "number";
}

export function saveEstimateSession(session: EstimateSession): void {
  window.sessionStorage.setItem(ESTIMATE_SESSION_KEY, JSON.stringify(session));
}

export function loadEstimateSession(): EstimateSession | null {
  const raw = window.sessionStorage.getItem(ESTIMATE_SESSION_KEY);
  if (!raw) return null;

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("The previous estimate could not be restored. Please calculate it again.");
  }

  if (!value || typeof value !== "object") {
    throw new Error("The previous estimate is incomplete. Please calculate it again.");
  }

  const session = value as Record<string, unknown>;
  if (!session.result || typeof session.result !== "object") {
    throw new Error("The previous estimate is incomplete. Please calculate it again.");
  }
  if (!isEstimateResult(session.result)) {
    throw new Error("The previous estimate is incomplete. Please calculate it again.");
  }

  return {
    workload: validateWorkload(session.workload),
    result: session.result,
    isDemo: session.isDemo === true,
  };
}
