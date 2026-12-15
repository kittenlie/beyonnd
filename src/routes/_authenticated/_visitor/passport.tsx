import { createFileRoute } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";

import { ShellPage } from "@/components/beyond/ShellPage";

export const Route = createFileRoute("/_authenticated/_visitor/passport")({
  head: () => ({
    meta: [
      { title: "Passport — BEYOND" },
      { name: "description", content: "Passport in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Passport — BEYOND" },
      { property: "og:description", content: "Passport in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <ShellPage titleKey="navPassport" icon={BookOpen} bodyKey="passportEmpty" />;
}
