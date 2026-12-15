import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { MIN_RESPONSES, canRefresh, cleanThemes } from "./insights";

export type InsightResult =
  | { status: "ok" }
  | { status: "too_few"; count: number }
  | { status: "too_soon" }
  | { status: "invalid" }
  | { status: "failed" };

const SCHEMA = {
  type: "object",
  properties: {
    themes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          type: { type: "string", enum: ["praise", "suggestion"] },
          response_ids: { type: "array", items: { type: "string" } },
          try_this: { type: ["string", "null"] },
        },
        required: ["label", "type", "response_ids", "try_this"],
        additionalProperties: false,
      },
    },
  },
  required: ["themes"],
  additionalProperties: false,
} as const;

/**
 * Groups a business's anonymous feedback into themes. The model sees only rating, chips, comment,
 * would_return and a short id per response: no names, no contacts. It returns ids, never numbers;
 * the app counts. Runs from 5 responses, at most once an hour, and the result is saved.
 */
export const refreshInsight = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ businessId: z.string().uuid(), lang: z.enum(["en", "ar"]) }).parse(input))
  .handler(async ({ data, context }): Promise<InsightResult> => {
    // Read as the caller: the view returns rows only to the owning business or an admin.
    const { data: rows, error } = await context.supabase
      .from("business_feedback")
      .select("id, rating, enjoyed_tags, improve_tags, comment, would_return, is_demo")
      .eq("business_id", data.businessId)
      .order("submitted_on", { ascending: false })
      .limit(300);
    if (error) throw new Error("Could not read the responses");
    if (rows.length < MIN_RESPONSES) return { status: "too_few", count: rows.length };

    const { data: last } = await context.supabase
      .from("insight_summaries")
      .select("generated_at")
      .eq("business_id", data.businessId)
      .order("generated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!canRefresh(last?.generated_at ?? null, Date.now())) return { status: "too_soon" };

    const shortToReal = new Map<string, string>();
    const responses = rows.flatMap((row, index) => {
      if (!row.id) return [];
      const short = `r${index + 1}`;
      shortToReal.set(short, row.id);
      return [
        {
          id: short,
          rating: row.rating,
          enjoyed: row.enjoyed_tags ?? [],
          could_be_better: row.improve_tags ?? [],
          comment: row.comment,
          would_return: row.would_return,
        },
      ];
    });

    let text = "";
    try {
      const { streamResponse } = await import("@lovable.dev/ai-gateway");
      const stream = await streamResponse({
        model: "openai/gpt-6.1-sol",
        instructions: [
          "You group visitor feedback for a small local business into themes.",
          "Use only the responses given. Do not invent anything.",
          "Never write digits, counts, percentages or totals anywhere: the app does the counting.",
          "Each theme lists the ids of the responses that support it.",
          "type is praise or suggestion. For a suggestion, try_this is one short practical line. For praise, try_this is null.",
          "At most six themes. A label is at most six words.",
          `Write label and try_this in ${data.lang === "ar" ? "Modern Standard Arabic" : "English"}.`,
        ].join(" "),
        input: JSON.stringify(responses),
        text: { format: { type: "json_schema", name: "feedback_themes", schema: SCHEMA, strict: true } },
      });
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") text += event.delta;
      }
    } catch (cause) {
      console.error("Insight summary failed", cause instanceof Error ? cause.message : "unknown");
      return { status: "failed" };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { status: "invalid" };
    }
    const themes = cleanThemes(parsed, new Set(shortToReal.keys()));
    if (!themes || themes.length === 0) return { status: "invalid" };

    const stored = themes.map((theme) => ({
      ...theme,
      responseIds: theme.responseIds.flatMap((short) => shortToReal.get(short) ?? []),
    }));
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: saveError } = await supabaseAdmin.from("insight_summaries").insert({
      business_id: data.businessId,
      response_count: rows.length,
      themes: { lang: data.lang, themes: stored },
      is_demo: rows.every((row) => row.is_demo === true),
    });
    if (saveError) {
      console.error("Insight summary not saved", saveError.message);
      return { status: "failed" };
    }
    return { status: "ok" };
  });
