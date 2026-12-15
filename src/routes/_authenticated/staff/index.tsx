import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { MapPin, Play, ScanLine } from "lucide-react";
import { useState } from "react";

import { Glyph } from "@/components/beyond/Glyph";
import { ExperienceNotFound, RouteError } from "@/components/beyond/RouteStates";
import { DemoBadge } from "@/components/beyond/Tags";
import type { DictKey } from "@/lib/i18n/dictionary";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { localized } from "@/lib/passport";
import { myAssignmentsQueryOptions, openShiftQueryOptions } from "@/lib/staff";
import { SHIFT_MESSAGE, isShiftOver } from "@/lib/stamping";
import { startShift } from "@/lib/stamps.functions";

export const Route = createFileRoute("/_authenticated/staff/")({
  head: () => ({
    meta: [
      { title: "Ambassador home — BEYOND" },
      { name: "description", content: "Your assigned places and shifts in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:title", content: "Ambassador home — BEYOND" },
      { property: "og:description", content: "Your assigned places and shifts in BEYOND, the Al Dhafra visitor passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(myAssignmentsQueryOptions(context.user.id)),
      context.queryClient.ensureQueryData(openShiftQueryOptions(context.user.id)),
    ]);
  },
  component: StaffHome,
  errorComponent: RouteError,
  notFoundComponent: ExperienceNotFound,
});

const bigButton =
  "tap-bounce inline-flex min-h-16 w-full items-center justify-center gap-3 rounded-full px-6 text-xl font-extrabold shadow-soft disabled:opacity-60";

function StaffHome() {
  const { t, lang } = useI18n();
  const { user } = Route.useRouteContext();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { data: assignments } = useSuspenseQuery(myAssignmentsQueryOptions(user.id));
  const { data: shift } = useSuspenseQuery(openShiftQueryOptions(user.id));
  const startFn = useServerFn(startShift);
  const [problem, setProblem] = useState<{ experienceId: string; message: DictKey } | null>(null);

  const start = useMutation({
    mutationFn: (experienceId: string) => startFn({ data: { experienceId } }),
    onMutate: () => setProblem(null),
    onSuccess: async (result, experienceId) => {
      await queryClient.invalidateQueries({ queryKey: ["staff"] });
      if (result.ok) await navigate({ to: "/staff/scan" });
      else setProblem({ experienceId, message: SHIFT_MESSAGE[result.reason] });
    },
    onError: (_error, experienceId) => setProblem({ experienceId, message: "shiftErrGeneric" }),
  });

  const places = assignments.flatMap((row) => (row.experience ? [{ ...row, experience: row.experience }] : []));
  const onShiftAt = shift && !isShiftOver(shift.started_at, Date.now()) ? shift.experience_id : null;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-secondary">{t("staffHomeTitle")}</h1>

      {places.length === 0 ? (
        <p className="rounded-2xl border bg-card p-6 text-center text-muted-foreground shadow-soft" data-testid="no-assignments">
          {t("noAssignments")}
        </p>
      ) : (
        <ul className="space-y-4">
          {places.map(({ id, experience, supervisor_name }) => {
            const title = localized(lang, experience.title_en, experience.title_ar).text;
            const area = localized(lang, experience.destination?.name_en, experience.destination?.name_ar).text;
            const live = experience.status === "live";
            const here = onShiftAt === experience.id;
            return (
              <li key={id} className="animate-card-in rounded-2xl border bg-card p-4 shadow-soft" data-testid="assignment">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
                  <span className="flex size-16 items-center justify-center rounded-full border-2 border-gold text-secondary">
                    <Glyph glyph={experience.stamp_glyph} className="size-7" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-lg leading-snug font-extrabold text-secondary">{title}</h2>
                    {area && (
                      <p className="flex items-center gap-1 text-muted-foreground">
                        <MapPin className="size-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{area}</span>
                      </p>
                    )}
                    {experience.is_demo && <DemoBadge className="mt-1" />}
                  </div>
                </div>
                {supervisor_name && (
                  <p className="mt-3 text-sm text-muted-foreground">{t("supervisorIs", { name: supervisor_name })}</p>
                )}
                <div className="mt-4">
                  {here ? (
                    <Link to="/staff/scan" className={`${bigButton} bg-success text-success-foreground`}>
                      <ScanLine className="size-7" aria-hidden="true" />
                      {t("scanVisitors")}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={!live || start.isPending}
                      onClick={() => start.mutate(experience.id)}
                      className={`${bigButton} bg-primary text-primary-foreground`}
                    >
                      <Play className="size-7 rtl:rotate-180" aria-hidden="true" />
                      {start.isPending && start.variables === experience.id ? t("working") : t("startShift")}
                    </button>
                  )}
                </div>
                {!live && <p className="mt-3 text-muted-foreground">{t("failNotLive")}</p>}
                {problem?.experienceId === experience.id && (
                  <p role="alert" className="mt-3 font-semibold text-destructive">
                    {t(problem.message)}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-center text-sm text-muted-foreground">{t("shiftAutoEndNote")}</p>
    </div>
  );
}
