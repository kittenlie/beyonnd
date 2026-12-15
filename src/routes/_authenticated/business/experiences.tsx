import { createFileRoute } from "@tanstack/react-router";
import { Tent } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/business/experiences")({
  head: () => ({
    meta: [
      { title: "Experiences — BEYOND" },
      { name: "description", content: "Experiences in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Experiences — BEYOND" },
      { property: "og:description", content: "Experiences in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navExperiences" icon={Tent} />;
}
