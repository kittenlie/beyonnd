import { createFileRoute } from "@tanstack/react-router";
import { UserRound } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/_visitor/profile")({
  head: () => ({
    meta: [
      { title: "Profile — BEYOND" },
      { name: "description", content: "Profile in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Profile — BEYOND" },
      { property: "og:description", content: "Profile in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navProfile" icon={UserRound} />;
}
