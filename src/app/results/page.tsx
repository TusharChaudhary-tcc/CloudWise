import type { Metadata } from "next";
import ResultsPageClient from "@/components/ResultsPageClient";

export const metadata: Metadata = {
  title: "Estimate Results | CloudWise",
  description: "Review cloud model recommendations, estimated monthly costs, and workload elasticity.",
};

export default function ResultsPage() {
  return <ResultsPageClient />;
}
