import { createFileRoute } from "@tanstack/react-router";
import { ClipboardList } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/staff/record")({
  head: () => ({
    meta: [
      { title: "My record — BEYOND" },
      { name: "description", content: "My record in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "My record — BEYOND" },
      { property: "og:description", content: "My record in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navMyRecord" icon={ClipboardList} />;
}
