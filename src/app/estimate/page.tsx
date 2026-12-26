import type { Metadata } from "next";
import WorkloadEstimator from "@/components/WorkloadEstimator";

export const metadata: Metadata = {
  title: "Cloud Estimator | CloudWise",
  description: "Compare cloud recommendations, monthly costs, and workload elasticity.",
};

export default function EstimatePage() {
  return <WorkloadEstimator />;
}
