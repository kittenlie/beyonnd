import { createFileRoute } from "@tanstack/react-router";
import { MessageSquareText } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/business/feedback")({
  head: () => ({
    meta: [
      { title: "Feedback — BEYOND" },
      { name: "description", content: "Feedback in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Feedback — BEYOND" },
      { property: "og:description", content: "Feedback in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navFeedback" icon={MessageSquareText} />;
}
