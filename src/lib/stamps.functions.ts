import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { hashScanToken, newScanToken, newShortCode, TOKEN_TTL_SECONDS } from "./scan-token.server";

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
