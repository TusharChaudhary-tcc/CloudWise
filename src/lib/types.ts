export type TrafficTemplate = "College ERP" | "Food Delivery" | "Uniform Traffic" | "Peak Hour Traffic";

export interface WorkloadInput {
  name: string;
  users: number;
  traffic: number[];
  storageGB: number;
  transferGB: number;
  osControl: boolean;
  campusOnly: boolean;
  trafficTemplate: TrafficTemplate;
}

export interface Recommendation {
  serviceModel: "IaaS" | "PaaS" | "SaaS";
  deploymentModel: "Public Cloud" | "Private Cloud" | "Hybrid Cloud";
  reasons: string[];
}

export interface CostBreakdown {
  option: "On-demand IaaS" | "Reserved IaaS" | "PaaS" | "SaaS" | "On-premise";
  compute: number;
  storage: number;
  transfer: number;
  total: number;
  formula: string;
  assumption: string;
}

export interface ElasticityHour {
  hour: number;
  traffic: number;
  needed: number;
  available: number;
  breached: boolean;
}

export interface ElasticityResult {
  hourly: ElasticityHour[];
  fixedInstances: number;
  wastePercentage: number;
  moneySaved: number;
  slaBreachHours: number[];
  autoscalingCost24h: number;
  fixedCost24h: number;
}

export interface EstimateResult {
  recommendation: Recommendation;
  costs: CostBreakdown[];
  elasticity: ElasticityResult;
  workload: WorkloadInput;
  calculatedPeakRps: number;
  additionalCost: { storage: number; transfer: number };
}

export interface SavedScenario {
  id: string;
  name: string;
  workload: WorkloadInput;
  recommendation: Recommendation;
  costs: CostBreakdown[];
  elasticity: ElasticityResult;
  createdAt: string;
}
