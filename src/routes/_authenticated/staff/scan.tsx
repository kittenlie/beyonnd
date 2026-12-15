import { createFileRoute } from "@tanstack/react-router";
import { ScanLine } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/staff/scan")({
  head: () => ({
    meta: [
      { title: "Scan — BEYOND" },
      { name: "description", content: "Scan in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Scan — BEYOND" },
      { property: "og:description", content: "Scan in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navScan" icon={ScanLine} />;
}
