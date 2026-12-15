import { createFileRoute } from "@tanstack/react-router";
import { House } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/staff/")({
  head: () => ({
    meta: [
      { title: "Ambassador home — BEYOND" },
      { name: "description", content: "Ambassador home in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Ambassador home — BEYOND" },
      { property: "og:description", content: "Ambassador home in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navHome" icon={House} />;
}
