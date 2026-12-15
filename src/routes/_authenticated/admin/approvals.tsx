import { createFileRoute } from "@tanstack/react-router";
import { UserCheck } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/admin/approvals")({
  head: () => ({
    meta: [
      { title: "Approvals — BEYOND" },
      { name: "description", content: "Approvals in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Approvals — BEYOND" },
      { property: "og:description", content: "Approvals in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navApprovals" icon={UserCheck} />;
}
