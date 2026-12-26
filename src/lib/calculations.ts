import { SYSTEM_PARAMETERS as p } from "./config";
import { CostBreakdown, ElasticityResult, EstimateResult, WorkloadInput } from "./types";
import { recommendWorkload } from "./recommendations";

export class WorkloadValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WorkloadValidationError";
  }
}

function numericValue(value: unknown, label: string): number {
  const parsed = typeof value === "number"
    ? value
    : typeof value === "string" && value.trim() !== ""
      ? Number(value.trim())
      : Number.NaN;
  if (!Number.isFinite(parsed)) throw new WorkloadValidationError(`${label} must be a valid number.`);
  return parsed;
}

function isTrafficTemplate(value: unknown): value is WorkloadInput["trafficTemplate"] {
  return typeof value === "string"
    && ["College ERP", "Food Delivery", "Uniform Traffic", "Peak Hour Traffic"].includes(value);
}

export function validateWorkload(raw: unknown): WorkloadInput {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new WorkloadValidationError("Workload JSON is required.");
  }
  const x = raw as Record<string, unknown>;
  const users = numericValue(x.users, "Number of users");
  const traffic = x.traffic;
  const storageGB = numericValue(x.storageGB, "Storage");
  const transferGB = numericValue(x.transferGB, "Outbound transfer");

  if (!Number.isSafeInteger(users) || users < 1) {
    throw new WorkloadValidationError("Number of users must be a positive whole number.");
  }
  if (!Array.isArray(traffic) || traffic.length !== 24) {
    throw new WorkloadValidationError("Exactly 24 hourly traffic values are required.");
  }
  const parsedTraffic = Array.from(traffic, (value, hour) => {
    const label = `Traffic for ${String(hour).padStart(2, "0")}:00`;
    const rps = numericValue(value, label);
    if (rps < 0) throw new WorkloadValidationError(`${label} must be zero or greater.`);
    return rps;
  });
  if (storageGB < 0) throw new WorkloadValidationError("Storage must be zero or greater.");
  if (transferGB < 0) throw new WorkloadValidationError("Outbound transfer must be zero or greater.");
  if (typeof x.osControl !== "boolean" || typeof x.campusOnly !== "boolean") {
    throw new WorkloadValidationError("OS control and campus residency choices are required.");
  }
  if (x.name !== undefined && typeof x.name !== "string") {
    throw new WorkloadValidationError("Scenario name must be text.");
  }
  if (x.trafficTemplate !== undefined && !isTrafficTemplate(x.trafficTemplate)) {
    throw new WorkloadValidationError("Traffic template is invalid.");
  }

  return {
    name: typeof x.name === "string" && x.name.trim() ? x.name.trim().slice(0, 80) : "Untitled scenario",
    users,
    traffic: parsedTraffic,
    storageGB,
    transferGB,
    osControl: x.osControl,
    campusOnly: x.campusOnly,
    trafficTemplate: isTrafficTemplate(x.trafficTemplate) ? x.trafficTemplate : "Uniform Traffic",
  };
}

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function iaasPlan(peakRps: number) {
  if (peakRps <= p.iaas.small.capacityRps) return { size: "Small" as const, instances: 1, ...p.iaas.small };
  if (peakRps <= p.iaas.medium.capacityRps) return { size: "Medium" as const, instances: 1, ...p.iaas.medium };
  if (peakRps <= p.iaas.large.capacityRps) return { size: "Large" as const, instances: 1, ...p.iaas.large };
  return { size: "Large" as const, instances: Math.ceil(peakRps / p.iaas.large.capacityRps), ...p.iaas.large };
}

export function calculateElasticity(traffic: number[]): ElasticityResult {
  const effectiveCapacity = p.paas.capacityRps * p.elasticity.targetUtilization;
  const hourly = traffic.map((rps, hour) => ({
    hour,
    traffic: rps,
    needed: Math.max(p.elasticity.minimumInstances, Math.ceil(rps / effectiveCapacity)),
    available: 1,
    breached: false,
  }));

  let available: number = p.elasticity.minimumInstances;
  const pendingScaleUps: Array<{ activationHour: number; count: number }> = [];
  const delayHours: number = p.elasticity.scaleUpDelayHours;
  hourly.forEach((row, index) => {
    for (let pendingIndex = pendingScaleUps.length - 1; pendingIndex >= 0; pendingIndex -= 1) {
      const pending = pendingScaleUps[pendingIndex];
      if (pending.activationHour <= index) {
        available += pending.count;
        pendingScaleUps.splice(pendingIndex, 1);
      }
    }

    if (index > 0 && hourly[index - 1].needed < available) {
      available = Math.max(p.elasticity.minimumInstances, available - 1);
    }

    const alreadyPending = pendingScaleUps.reduce((total, pending) => total + pending.count, 0);
    const additionalInstances = Math.max(0, row.needed - available - alreadyPending);
    if (additionalInstances > 0) {
      if (delayHours === 0) {
        available += additionalInstances;
      } else {
        pendingScaleUps.push({
          activationHour: index + delayHours,
          count: additionalInstances,
        });
      }
    }

    row.available = available;
    row.breached = available * effectiveCapacity < row.traffic;
  });

  const fixedInstances = Math.max(p.elasticity.minimumInstances, Math.ceil(Math.max(...traffic) / effectiveCapacity));
  const fixedCost24h = roundCurrency(fixedInstances * p.paas.costPerHour * 24);
  const autoscalingCost24h = roundCurrency(hourly.reduce((sum, row) => sum + row.available * p.paas.costPerHour, 0));
  const provisionedCapacity = hourly.reduce((sum, row) => sum + row.available * effectiveCapacity, 0);
  const wastedCapacity = hourly.reduce(
    (sum, row) => sum + Math.max(0, row.available * effectiveCapacity - row.traffic),
    0
  );
  const wastePercentage = provisionedCapacity > 0
    ? roundCurrency((wastedCapacity / provisionedCapacity) * 100)
    : 0;

  return {
    hourly,
    fixedInstances,
    wastePercentage,
    moneySaved: roundCurrency(fixedCost24h - autoscalingCost24h),
    slaBreachHours: hourly.filter((row) => row.breached).map((row) => row.hour),
    autoscalingCost24h,
    fixedCost24h,
  };
}

export function calculateCosts(input: WorkloadInput): { peakRps: number; costs: CostBreakdown[] } {
  const peakRps = Math.max(...input.traffic);
  const storage = roundCurrency(input.storageGB * p.storageCostPerGBMonth);
  const transfer = roundCurrency(input.transferGB * p.transferCostPerGB);
  const plan = iaasPlan(peakRps);

  const onDemandCompute = roundCurrency(plan.instances * plan.costPerHour * p.monthHours);
  const reservedCompute = roundCurrency(onDemandCompute * (1 - p.reservedDiscount));
  const paasInstances = Math.max(1, Math.ceil(peakRps / p.paas.capacityRps));
  const paasCompute = roundCurrency(paasInstances * p.paas.costPerHour * p.monthHours);
  const saasCompute = roundCurrency(input.users * p.saasCostPerUserMonth);
  const onPremServers = Math.max(1, Math.ceil(peakRps / p.iaas.large.capacityRps));
  const onPremCompute = roundCurrency(
    onPremServers * (p.onPrem.purchase / p.amortizationMonths) + p.onPrem.monthlyPowerAndUpkeep
  );

  const costs: CostBreakdown[] = [
    {
      option: "On-demand IaaS",
      compute: onDemandCompute,
      storage,
      transfer,
      total: roundCurrency(onDemandCompute + storage + transfer),
      formula: `${plan.instances} × ${plan.size} VM × ₹${plan.costPerHour}/hour × ${p.monthHours} hours`,
      assumption: `${plan.size} VM selected for ${peakRps} RPS peak capacity.`,
    },
    {
      option: "Reserved IaaS",
      compute: reservedCompute,
      storage,
      transfer,
      total: roundCurrency(reservedCompute + storage + transfer),
      formula: `On-demand compute ₹${onDemandCompute} × (1 - ${p.reservedDiscount * 100}%)`,
      assumption: `Reserved rate is ${p.reservedDiscount * 100}% lower and every VM is charged for all ${p.monthHours} hours.`,
    },
    {
      option: "PaaS",
      compute: paasCompute,
      storage,
      transfer,
      total: roundCurrency(paasCompute + storage + transfer),
      formula: `${paasInstances} × ₹${p.paas.costPerHour}/hour × ${p.monthHours} hours`,
      assumption: `Monthly comparison provisions enough ${p.paas.capacityRps}-RPS app instances for peak traffic.`,
    },
    {
      option: "SaaS",
      compute: saasCompute,
      storage,
      transfer,
      total: roundCurrency(saasCompute + storage + transfer),
      formula: `${input.users} users × ₹${p.saasCostPerUserMonth}/user/month`,
      assumption: "Simplified SaaS model includes unlimited capacity.",
    },
    {
      option: "On-premise",
      compute: onPremCompute,
      storage,
      transfer,
      total: roundCurrency(onPremCompute + storage + transfer),
      formula: `${onPremServers} × ₹${p.onPrem.purchase} ÷ ${p.amortizationMonths} months + ₹${p.onPrem.monthlyPowerAndUpkeep} upkeep`,
      assumption: `Large server equivalent, large VM capacity of ${p.iaas.large.capacityRps} RPS.`,
    },
  ];
  return { peakRps, costs };
}

export function estimateWorkload(raw: unknown): EstimateResult {
  const workload = validateWorkload(raw);
  const { peakRps, costs } = calculateCosts(workload);
  return {
    workload,
    calculatedPeakRps: peakRps,
    recommendation: recommendWorkload(workload),
    costs,
    elasticity: calculateElasticity(workload.traffic),
    additionalCost: {
      storage: roundCurrency(workload.storageGB * p.storageCostPerGBMonth),
      transfer: roundCurrency(workload.transferGB * p.transferCostPerGB),
    },
  };
}
