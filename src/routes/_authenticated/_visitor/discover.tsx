import { createFileRoute } from "@tanstack/react-router";
import { Compass } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/_visitor/discover")({
  head: () => ({
    meta: [
      { title: "Discover — BEYOND" },
      { name: "description", content: "Discover in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Discover — BEYOND" },
      { property: "og:description", content: "Discover in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navDiscover" icon={Compass} />;
}
