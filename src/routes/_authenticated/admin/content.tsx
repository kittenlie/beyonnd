import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/admin/content")({
  head: () => ({
    meta: [
      { title: "Content — BEYOND" },
      { name: "description", content: "Content in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Content — BEYOND" },
      { property: "og:description", content: "Content in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navContent" icon={FileText} />;
}
