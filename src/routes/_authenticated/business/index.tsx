import { createFileRoute } from "@tanstack/react-router";
import { LayoutDashboard } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/business/")({
  head: () => ({
    meta: [
      { title: "Business overview — BEYOND" },
      { name: "description", content: "Business overview in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Business overview — BEYOND" },
      { property: "og:description", content: "Business overview in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navOverview" icon={LayoutDashboard} />;
}
