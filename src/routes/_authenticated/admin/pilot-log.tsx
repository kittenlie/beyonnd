import { createFileRoute } from "@tanstack/react-router";
import { NotebookPen } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/admin/pilot-log")({
  head: () => ({
    meta: [
      { title: "Pilot log — BEYOND" },
      { name: "description", content: "Pilot log in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Pilot log — BEYOND" },
      { property: "og:description", content: "Pilot log in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navPilotLog" icon={NotebookPen} />;
}
