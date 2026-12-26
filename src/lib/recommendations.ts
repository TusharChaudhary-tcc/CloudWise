import { Recommendation, WorkloadInput } from "./types";

export const SERVICE_RULES = [
  "OS-level control is required -> IaaS.",
  "Without an OS-control requirement, 50 or more users -> PaaS.",
  "Without an OS-control requirement, fewer than 50 users -> SaaS.",
];

export const DEPLOYMENT_RULES = [
  "Without a campus-only data requirement -> Public Cloud.",
  "With campus-only data and at least 1,000 GB monthly transfer or 200 users -> Hybrid Cloud.",
  "With campus-only data and neither external-capacity threshold met -> Private Cloud.",
];

export function recommendWorkload(input: WorkloadInput): Recommendation {
  const reasons: string[] = [];
  let serviceModel: Recommendation["serviceModel"];

  if (input.osControl) {
    serviceModel = "IaaS";
    reasons.push("OS-level control is required, so IaaS provides the needed operating-system access.");
  } else if (input.users >= 50) {
    serviceModel = "PaaS";
    reasons.push("The workload has no stated OS-control need and may benefit from PaaS scaling for a larger user base.");
  } else {
    serviceModel = "SaaS";
    reasons.push("A standard workload with no infrastructure management requirement is best represented by SaaS.");
  }

  let deploymentModel: Recommendation["deploymentModel"];
  if (input.campusOnly) {
    const externalUseful = input.transferGB >= 1000 || input.users >= 200;
    deploymentModel = externalUseful ? "Hybrid Cloud" : "Private Cloud";
    reasons.push(
      externalUseful
        ? "Data must remain on campus, while external cloud use is still useful for overflow or public-facing capability, favoring Hybrid Cloud."
        : "Data must remain on campus, with no substantial external-cloud capability need stated, favoring Private Cloud."
    );
  } else {
    deploymentModel = "Public Cloud";
    reasons.push("No campus-only residency requirement was stated, so Public Cloud is the suitable default.");
  }

  return { serviceModel, deploymentModel, reasons };
}
