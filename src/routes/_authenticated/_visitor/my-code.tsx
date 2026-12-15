import { createFileRoute } from "@tanstack/react-router";
import { QrCode } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/_visitor/my-code")({
  head: () => ({
    meta: [
      { title: "My code — BEYOND" },
      { name: "description", content: "My code in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "My code — BEYOND" },
      { property: "og:description", content: "My code in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navMyCode" icon={QrCode} />;
}
