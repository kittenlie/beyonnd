import { createFileRoute } from "@tanstack/react-router";
import { Store } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/business/profile")({
  head: () => ({
    meta: [
      { title: "Business profile — BEYOND" },
      { name: "description", content: "Business profile in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Business profile — BEYOND" },
      { property: "og:description", content: "Business profile in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navProfile" icon={Store} />;
}
