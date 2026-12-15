import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { MemberCard } from "@/components/beyond/MemberCard";
import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { ScanCode } from "@/components/beyond/ScanCode";
import { profileQueryOptions } from "@/lib/account";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { myStampsQueryOptions } from "@/lib/visitor";

export const Route = createFileRoute("/_authenticated/_visitor/my-code")({
  head: () => ({
    meta: [
      { title: "My code — BEYOND" },
      { name: "description", content: "Your BEYOND member card and scan code." },
      { property: "og:title", content: "My code — BEYOND" },
      { property: "og:description", content: "Your BEYOND member card and scan code." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQueryOptions(context.user.id)),
  component: MyCodePage,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

function MyCodePage() {
  const { t } = useI18n();
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileQueryOptions(user.id));
  const { data: stamps = [] } = useQuery(myStampsQueryOptions(user.id));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-secondary">{t("navMyCode")}</h1>
      <MemberCard
        name={profile?.display_name ?? ""}
        beyondId={profile?.beyond_id ?? ""}
        memberSince={profile?.created_at ?? new Date().toISOString()}
        stampCount={stamps.length}
      />
      <ScanCode />
    </div>
  );
}
