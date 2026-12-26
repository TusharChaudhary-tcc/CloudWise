import type { Metadata } from "next";
import LearningCenter from "@/components/LearningCenter";

export const metadata: Metadata = {
  title: "Explore Cloud | CloudWise Learning Center",
  description: "Learn cloud computing with interactive lessons, examples, and knowledge checks.",
};

export default function LearningPage() {
  return <LearningCenter />;
}
