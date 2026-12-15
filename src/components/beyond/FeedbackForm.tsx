import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import type { DictKey } from "@/lib/i18n/dictionary";
import { ENJOYED_CHIPS as ENJOYED, IMPROVE_CHIPS as IMPROVE } from "@/lib/feedback";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { cn } from "@/lib/utils";

const RETURN: readonly { id: "yes" | "maybe" | "no"; label: DictKey }[] = [
  { id: "yes", label: "yes" },
  { id: "maybe", label: "fbMaybe" },
  { id: "no", label: "no" },
];

const chip =
  "tap-bounce inline-flex min-h-11 items-center rounded-full border px-4 font-semibold focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
const chipOn = "border-primary bg-primary text-primary-foreground";
const chipOff = "bg-background text-foreground";

interface FeedbackFormProps {
  stampId: string;
  userId: string;
  email: string;
  /** Contact can only be shared when the experience belongs to a business. */
  businessId: string | null;
  isMinor: boolean;
  onDone: () => void;
  /** "Skip all": leaves without sending anything. */
  onSkip: () => void;
}

function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

/** Optional, anonymous feedback on one stamped visit. Contact sharing is off unless ticked. */
export function FeedbackForm({ stampId, userId, email, businessId, isMinor, onDone, onSkip }: FeedbackFormProps) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [enjoyed, setEnjoyed] = useState<string[]>([]);
  const [improve, setImprove] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [wouldReturn, setWouldReturn] = useState<"yes" | "maybe" | "no" | null>(null);
  const [share, setShare] = useState(false);
  const [contact, setContact] = useState(email);
  const [missingContact, setMissingContact] = useState(false);
  const canShare = !isMinor && businessId !== null;
  const empty = rating === 0 && enjoyed.length === 0 && improve.length === 0 && comment.trim() === "" && wouldReturn === null;

  const send = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("feedback")
        .insert({
          stamp_id: stampId,
          visitor_id: userId,
          rating: rating === 0 ? null : rating,
          enjoyed_tags: enjoyed,
          improve_tags: improve,
          comment: comment.trim() || null,
          would_return: wouldReturn,
        })
        .select("id")
        .single();
      if (error) throw error;
      if (share && canShare && businessId) {
        const shared = await supabase
          .from("contact_shares")
          .insert({ feedback_id: data.id, business_id: businessId, contact_value: contact.trim() });
        if (shared.error) throw shared.error;
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["feedback", userId] }),
    onSuccess: onDone,
  });

  return (
    <form
      className="space-y-5 text-start"
      onSubmit={(event) => {
        event.preventDefault();
        // Every part is optional; with nothing filled in there is nothing to send.
        if (empty && !share) return onSkip();
        if (share && canShare && contact.trim() === "") return setMissingContact(true);
        send.mutate();
      }}
    >
      <fieldset>
        <legend className="font-bold">{t("fbRating")}</legend>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={t("fbRatingN", { n })}
              aria-pressed={rating === n}
              onClick={() => setRating(rating === n ? 0 : n)}
              className="tap-bounce inline-flex size-11 items-center justify-center rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Star
                className={cn("size-8", n <= rating ? "fill-gold text-gold" : "text-muted-foreground")}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-bold">{t("fbEnjoyed")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ENJOYED.map((tag) => (
            <button
              key={tag.id}
              type="button"
              aria-pressed={enjoyed.includes(tag.id)}
              onClick={() => setEnjoyed((list) => toggle(list, tag.id))}
              className={cn(chip, enjoyed.includes(tag.id) ? chipOn : chipOff)}
            >
              {t(tag.label)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-bold">{t("fbImprove")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {IMPROVE.map((tag) => (
            <button
              key={tag.id}
              type="button"
              aria-pressed={improve.includes(tag.id)}
              onClick={() => setImprove((list) => toggle(list, tag.id))}
              className={cn(chip, improve.includes(tag.id) ? chipOn : chipOff)}
            >
              {t(tag.label)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-bold">{t("fbReturn")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {RETURN.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={wouldReturn === option.id}
              onClick={() => setWouldReturn(wouldReturn === option.id ? null : option.id)}
              className={cn(chip, wouldReturn === option.id ? chipOn : chipOff)}
            >
              {t(option.label)}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block">
        <span className="font-bold">{t("fbComment")}</span>
        <textarea
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={500}
          rows={3}
          className="mt-2 block w-full rounded-2xl border bg-background px-4 py-3 text-base focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>

      <p className="text-muted-foreground">{t("fbAnonymous")}</p>

      {canShare && (
        <div className="rounded-2xl border bg-background p-4">
          <label className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
            <Checkbox
              checked={share}
              onCheckedChange={(value) => setShare(value === true)}
              className="mt-1 size-6"
            />
            <span className="break-words font-semibold">{t("fbContactBox")}</span>
          </label>
          {share && (
            <label className="mt-3 block">
              <span className="text-sm">{t("fbContactField")}</span>
              <input
                dir="ltr"
                value={contact}
                onChange={(event) => {
                  setContact(event.target.value);
                  setMissingContact(false);
                }}
                maxLength={120}
                autoComplete="email"
                className="mt-1 block min-h-12 w-full rounded-2xl border bg-card px-4 text-base focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>
          )}
          {missingContact && (
            <p role="alert" className="mt-2 text-destructive">
              {t("fbContactRequired")}
            </p>
          )}
          <p className="mt-2 text-sm text-muted-foreground">{t("fbShareNote")}</p>
        </div>
      )}

      {send.isError && (
        <p role="alert" className="text-destructive">
          {t("errGeneric")}
        </p>
      )}

      <div className="sticky bottom-0 -mx-1 grid grid-cols-2 gap-3 bg-background px-1 py-3">
        <button
          type="button"
          onClick={onSkip}
          className="inline-flex min-h-12 items-center justify-center rounded-full border px-4 font-bold text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t("skipAll")}
        </button>
        <button
          type="submit"
          disabled={send.isPending}
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-4 font-bold text-primary-foreground shadow-soft disabled:opacity-60"
        >
          {send.isPending ? t("working") : t("fbSend")}
        </button>
      </div>
    </form>
  );
}
