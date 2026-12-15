import { createFileRoute } from "@tanstack/react-router";
import { ChartNoAxesColumn } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/admin/evidence")({
  head: () => ({
    meta: [
      { title: "Evidence — BEYOND" },
      { name: "description", content: "Evidence in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Evidence — BEYOND" },
      { property: "og:description", content: "Evidence in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navEvidence" icon={ChartNoAxesColumn} />;
}
