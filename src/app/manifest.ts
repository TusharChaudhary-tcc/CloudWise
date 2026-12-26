import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CloudWise",
    short_name: "CloudWise",
    description: "Cloud workload, architecture, and cost analytics.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F5EF",
    theme_color: "#171511",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
