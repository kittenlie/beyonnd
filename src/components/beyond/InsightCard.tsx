import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles } from "lucide-react";
import { useState } from "react";

import { latestInsightQueryOptions } from "@/lib/business";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { MIN_RESPONSES, canRefresh, nextRefreshAt, readStoredThemes, themeCount } from "@/lib/insights";
import { refreshInsight, type InsightResult } from "@/lib/insights.functions";
import { formatDate } from "@/lib/passport";
import { formatTime } from "@/lib/stamping";

import { cardClass, primaryButton, quietButton } from "./Fields";

interface Comment {
  id: string;
  text: string;
}

function RawComments({ comments }: { comments: readonly Comment[] }) {
  const { t } = useI18n();
  if (comments.length === 0) return <p className="mt-3 text-muted-foreground">{t("noComments")}</p>;
  return (
    <ul className="mt-3 space-y-2" data-testid="raw-comments">
      {comments.map((comment) => (
        <li key={comment.id} className="rounded-2xl border bg-background p-3">
          {comment.text}
        </li>
      ))}
    </ul>
  );
}

/** The AI summary. Below 5 responses there is no AI text at all, only the raw comments. */
export function InsightCard({
  businessId,
  responseIds,
  comments,
}: {
  businessId: string;
  responseIds: readonly string[];
  comments: readonly Comment[];
}) {
  const { t, lang } = useI18n();
  const queryClient = useQueryClient();
  const enough = responseIds.length >= MIN_RESPONSES;
  const latest = useQuery({ ...latestInsightQueryOptions(businessId), enabled: enough });
  const run = useServerFn(refreshInsight);
  const [outcome, setOutcome] = useState<InsightResult["status"] | null>(null);
  const refresh = useMutation({
    mutationFn: () => run({ data: { businessId, lang } }),
    onSuccess: async (result) => {
      setOutcome(result.status);
      await queryClient.invalidateQueries({ queryKey: ["business", "insight", businessId] });
    },
    onError: () => setOutcome("failed"),
  });

  const stored = enough && latest.data ? readStoredThemes(latest.data.themes) : null;
  const existing = new Set(responseIds);
  const themes = (stored?.themes ?? [])
    .map((theme) => ({ ...theme, n: themeCount(theme, existing) }))
    .filter((theme) => theme.n > 0);
  const generatedAt = latest.data?.generated_at ?? null;
  const mayRefresh = canRefresh(generatedAt, Date.now());

  return (
    <section className={cardClass} aria-labelledby="ai-summary" data-testid="insight-card">
      <h2 id="ai-summary" className="flex items-center gap-2 font-bold text-secondary">
        <Sparkles className="size-5 text-gold" aria-hidden="true" />
        {t("aiSummary")}
      </h2>

      {!enough ? (
        <>
          <p className="mt-2 font-semibold" data-testid="insight-not-enough">
            {t("aiNotEnough", { n: responseIds.length })}
          </p>
          <RawComments comments={comments} />
        </>
      ) : (
        <>
          {refresh.isPending && (
            <div role="status" className="mt-3 space-y-2">
              <p className="text-muted-foreground">{t("aiWorking")}</p>
              <div className="h-4 animate-pulse rounded-full bg-border" />
              <div className="h-4 w-3/4 animate-pulse rounded-full bg-border" />
            </div>
          )}
          {!refresh.isPending && (outcome === "invalid" || outcome === "failed") && (
            <>
              <p role="alert" className="mt-2 font-semibold text-destructive">
                {t(outcome === "invalid" ? "aiInvalid" : "aiFailed")}
              </p>
              <RawComments comments={comments} />
            </>
          )}
          {!refresh.isPending && themes.length > 0 && generatedAt && latest.data && (
            <>
              <ul className="mt-3 space-y-3" data-testid="insight-themes">
                {themes.map((theme) => (
                  <li key={theme.label} className="rounded-2xl border bg-background p-3">
                    <p className="flex flex-wrap items-center gap-2">
                      <span
                        className={
                          theme.type === "praise"
                            ? "rounded-full bg-success px-2.5 py-0.5 text-sm font-bold text-success-foreground"
                            : "rounded-full bg-gold px-2.5 py-0.5 text-sm font-bold text-gold-foreground"
                        }
                      >
                        {t(theme.type === "praise" ? "aiPraise" : "aiSuggestion")}
                      </span>
                      <span className="font-bold">{theme.label}</span>
                      <span className="text-sm text-muted-foreground" data-testid="theme-count">
                        {t("responsesN", { n: theme.n })}
                      </span>
                    </p>
                    {theme.tip && <p className="mt-1 text-foreground">{t("aiTry", { tip: theme.tip })}</p>}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-muted-foreground" data-testid="insight-footer">
                {t("aiFooter", { n: latest.data.response_count, date: formatDate(lang, generatedAt) })}
              </p>
            </>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={refresh.isPending || !mayRefresh || latest.isPending}
              onClick={() => refresh.mutate()}
              className={generatedAt ? quietButton : primaryButton}
            >
              {t(generatedAt ? (outcome === "invalid" || outcome === "failed" ? "tryAgain" : "aiRefresh") : outcome ? "tryAgain" : "aiCreate")}
            </button>
            {generatedAt && !mayRefresh && (
              <p className="text-sm text-muted-foreground">
                {t("aiRefreshWait", { time: formatTime(lang, new Date(nextRefreshAt(generatedAt)).toISOString()) })}
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
