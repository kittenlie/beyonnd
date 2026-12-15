import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { hashScanToken, newScanToken, newShortCode, TOKEN_TTL_SECONDS } from "./scan-token.server";
import { toRedeemReason, toShiftReason, type RedeemResult, type ShiftResult } from "./stamping";

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
const text = (value: unknown) => (typeof value === "string" ? value : null);

/** Gives the signed-in visitor a fresh single-use scan token. A new token cancels the previous one. */
export const issueScanToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isVisitor, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "visitor",
    });
    if (roleError || !isVisitor) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const token = newScanToken();
    const code = newShortCode();

    const { error: cancelError } = await supabaseAdmin
      .from("scan_tokens")
      .delete()
      .eq("visitor_id", context.userId)
      .is("used_at", null);
    if (cancelError) throw new Error("Could not cancel the previous token");

    const { error: insertError } = await supabaseAdmin.from("scan_tokens").insert({
      visitor_id: context.userId,
      token_hash: await hashScanToken(token),
      short_code: code,
      expires_at: new Date(Date.now() + TOKEN_TTL_SECONDS * 1000).toISOString(),
    });
    if (insertError) throw new Error("Could not issue a token");

    return { token, code, ttlSeconds: TOKEN_TTL_SECONDS };
  });

const redeemInput = z.union([
  z.object({
    method: z.literal("qr"),
    token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
    ownerExperienceId: z.string().uuid().optional(),
  }),
  z.object({
    method: z.literal("code"),
    beyondId: z.string().regex(/^BND-[A-Z0-9]{4}$/),
    code: z.string().regex(/^\d{6}$/),
    ownerExperienceId: z.string().uuid().optional(),
  }),
]);

/**
 * The only way a stamp is created. An ambassador stamps at the place of their open shift (the server reads it);
 * an owner names one of their own experiences, which the database checks. Every outcome lands in the audit log.
 */
export const redeemStamp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => redeemInput.parse(input))
  .handler(async ({ data, context }): Promise<RedeemResult> => {
    const { data: allowed, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: data.ownerExperienceId ? "business" : "staff",
    });
    if (roleError || !allowed) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // The generated types mark every argument as required; the database function takes the unused ones as null.
    const args = {
      _actor_id: context.userId,
      _method: data.method,
      _token_hash: data.method === "qr" ? await hashScanToken(data.token) : null,
      _beyond_id: data.method === "code" ? data.beyondId : null,
      _code: data.method === "code" ? data.code : null,
      _owner_experience_id: data.ownerExperienceId ?? null,
    } as unknown as {
      _actor_id: string;
      _method: "qr" | "code";
      _token_hash: string;
      _beyond_id: string;
      _code: string;
      _owner_experience_id: string;
    };
    const { data: raw, error } = await supabaseAdmin.rpc("redeem_stamp", args);
    if (error) {
      console.error("redeem_stamp failed", error.message);
      throw new Error("Could not check the code");
    }
    const result = asRecord(raw);
    if (result["ok"] !== true) return { ok: false, reason: toRedeemReason(result["reason"]) };
    return {
      ok: true,
      stampId: text(result["stamp_id"]) ?? "",
      firstName: text(result["first_name"]) ?? "",
      beyondId: text(result["beyond_id"]) ?? "",
      glyph: text(result["glyph"]),
      titleEn: text(result["title_en"]),
      titleAr: text(result["title_ar"]),
    };
  });

/** Starts a shift at an assigned, live place. Any shift already open is ended first. */
export const startShift = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ experienceId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }): Promise<ShiftResult> => {
    const { data: isStaff, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "staff",
    });
    if (roleError || !isStaff) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: raw, error } = await supabaseAdmin.rpc("start_shift", {
      _staff_id: context.userId,
      _experience_id: data.experienceId,
    });
    if (error) {
      console.error("start_shift failed", error.message);
      throw new Error("Could not start the shift");
    }
    const result = asRecord(raw);
    return result["ok"] === true ? { ok: true } : { ok: false, reason: toShiftReason(result["reason"]) };
  });

/** Ends the caller's open shift. A shift past 10 hours is closed at the 10-hour mark. */
export const endShift = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isStaff, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "staff",
    });
    if (roleError || !isStaff) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("end_shift", { _staff_id: context.userId });
    if (error) {
      console.error("end_shift failed", error.message);
      throw new Error("Could not end the shift");
    }
    return { ok: true };
  });
