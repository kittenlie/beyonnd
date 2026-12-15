import { createFileRoute } from "@tanstack/react-router";
import { ScrollText } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/admin/audit")({
  head: () => ({
    meta: [
      { title: "Audit — BEYOND" },
      { name: "description", content: "Audit in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Audit — BEYOND" },
      { property: "og:description", content: "Audit in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navAudit" icon={ScrollText} />;
}
