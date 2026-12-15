import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const DEMO_ACCOUNTS = {
  visitor: { email: "demo.visitor@beyond-demo.example", name: "Demo Visitor", requested: null },
  staff: { email: "demo.ambassador@beyond-demo.example", name: "Demo Ambassador", requested: "staff" },
  business: { email: "demo.business@beyond-demo.example", name: "Demo Business", requested: "business" },
} as const;
type DemoRole = keyof typeof DEMO_ACCOUNTS;

async function demoModeOn(): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("app_settings").select("value").eq("key", "demo_mode").maybeSingle();
  return data?.value === true;
}

/** Whether the sign-in screen may show the demo quick-login buttons. Returns only yes or no. */
export const getDemoMode = createServerFn({ method: "GET" }).handler(async () => ({ on: await demoModeOn() }));

/**
 * Signs in as one of the three demo accounts. Works only while an Admin has demo mode on,
 * and only for the fixed demo accounts, which are linked to demo records alone.
 */
export const demoLogin = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ role: z.enum(["visitor", "staff", "business"]) }).parse(input))
  .handler(async ({ data }): Promise<{ tokenHash: string | null }> => {
    if (!(await demoModeOn())) return { tokenHash: null };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: link, error } = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email: DEMO_ACCOUNTS[data.role].email,
    });
    if (error) return { tokenHash: null };
    return { tokenHash: link.properties.hashed_token };
  });

/** Creates the demo accounts if needed and loads the demo set. Admins only, demo mode only. */
export const loadDemoData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean }> => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Forbidden");
    if (!(await demoModeOn())) return { ok: false };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: listed, error: listError } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) throw new Error("Could not read accounts");
    const ids = {} as Record<DemoRole, string>;
    for (const role of Object.keys(DEMO_ACCOUNTS) as DemoRole[]) {
      const account = DEMO_ACCOUNTS[role];
      const existing = listed.users.find((user) => user.email === account.email);
      if (existing) {
        ids[role] = existing.id;
        continue;
      }
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email: account.email,
        email_confirm: true,
        password: `${crypto.randomUUID()}${crypto.randomUUID()}`,
        user_metadata: { display_name: account.name, ...(account.requested ? { requested_role: account.requested } : {}) },
      });
      if (error || !created.user) throw new Error("Could not create a demo account");
      ids[role] = created.user.id;
    }
    const { error } = await supabaseAdmin.rpc("load_demo_data", {
      _visitor: ids.visitor,
      _staff: ids.staff,
      _owner: ids.business,
    });
    if (error) {
      console.error("load_demo_data failed", error.message);
      throw new Error("Could not load the demo data");
    }
    await supabaseAdmin.from("audit_log").insert({ actor_id: context.userId, action: "demo_loaded", entity: "demo" });
    return { ok: true };
  });

/** Removes every demo row and the demo accounts. Admins only. */
export const removeDemoData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean }> => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Forbidden");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: users, error } = await supabaseAdmin.rpc("remove_demo_data");
    if (error) {
      console.error("remove_demo_data failed", error.message);
      throw new Error("Could not remove the demo data");
    }
    for (const id of users ?? []) {
      const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(id);
      if (deleteError) console.error("Demo account not removed", deleteError.message);
    }
    await supabaseAdmin.from("audit_log").insert({ actor_id: context.userId, action: "demo_removed", entity: "demo" });
    return { ok: true };
  });
