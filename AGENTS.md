<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- All UI text goes through `src/lib/i18n/dictionary.ts` (`en` and `ar` share keys) and `useI18n()`; never hard-code strings. Why: the app is bilingual with live RTL switching.
- Use logical Tailwind classes (`ms/me/ps/pe`, `start/end`) and `rtl:rotate-180` on directional icons. Why: Arabic is a true RTL layout.
- Colours come only from the tokens in `src/styles.css` (`gold` is decorative). Why: fixed brand palette, light theme only.
- Signed-in screens live under `src/routes/_authenticated/`; each role area has a `route.tsx` layout that guards with `roleAccess()` from `src/lib/roles.ts` and renders `AppShell`. Why: one guard and one nav per role.
- Route guards only hide screens; access is enforced by RLS and `has_role()` (active status only) in the database. Why: the browser is never trusted.
- `scan_tokens`, `stamps`, `shifts`, `insight_summaries` and `audit_log` have no browser write grants; write them only from server functions with the admin client after checking the caller. Why: stamp rules are server-enforced.
- Businesses read feedback only via the `business_feedback` view and other users read businesses via `businesses_public`. Why: visitor identity and private contact details must never leak.
- Signup role intent travels in sign-up metadata and is applied by the `handle_new_user` trigger, which only ever creates pending business/staff requests. Why: admin can never be self-assigned.
- Brand components live in `src/components/beyond/`. Why: keeps shadcn `ui/` untouched.
- `experiences.story_en/story_ar` are not readable from the browser (column grants); read them only with the `experience_story` RPC, which returns a story to a stamped visitor, the owning business or an admin. Never `select("*")` on `experiences`. Why: a story unlocks only after a visit.
- Scan tokens are issued by `issueScanToken` in `src/lib/stamps.functions.ts`; only the SHA-256 hash from `hashScanToken` (`src/lib/scan-token.server.ts`) is stored, and redeeming must hash the scanned value the same way. Why: one token format for issuing and redeeming.
- Visitor reads go through the query options in `src/lib/visitor.ts`; pure passport rules (pages, collection progress, tilt) live in `src/lib/passport.ts` with tests in `src/test/passport.test.ts`. Why: screens and the stamp-arrival watcher share one cache.
- New-stamp detection lives only in `StampArrival`, mounted once in the visitor layout (live updates plus polling on My code). Why: one arrival flow, never two.
- Elevation and motion use the `shadow-soft/lift/book/nav` tokens and the `animate-*` and `tap-bounce` utilities in `src/styles.css`. Why: one warm shadow and motion language.
- Stamps and shifts are written only by the database functions `redeem_stamp`, `start_shift` and `end_shift` (service role), called from `src/lib/stamps.functions.ts`. Why: checks, token burn and audit log are one transaction.
- Every stamp outcome is an `audit_log` row; the lockout counts `stamp_failed` rows. Why: the log is also the rate limiter.
- Staff and owners see visitors only through `my_recent_stamps`. Why: no searching or browsing visitors.
- Staff reads use `src/lib/staff.ts` (keys start `["staff", ...]`); pure scan and shift rules and refusal messages live in `src/lib/stamping.ts`, tested in `src/test/stamping.test.ts`. Why: one cache, one reason map.
- `StampScanner` is shared by `/staff/scan` and `/business/scan`. Why: owners get the same scan screen.
- Place guides live in `src/lib/editorial.ts` and every claim needs a matching source in `src/lib/sources.ts` (shown on `/admin/content`). Why: content must be researched, and sources stay admin-only.
- Visitor screens show no DEMO/Unverified badges; sample status is disclosed once by `storiesNote` on Discover, while `is_demo` stays in data and admin/staff views. Why: clean visitor UI without hiding demo separation.
