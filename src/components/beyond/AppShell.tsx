import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, type LinkProps } from "@tanstack/react-router";
import { CircleUserRound, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { profileQueryOptions, rolesQueryOptions, savePreferredRole } from "@/lib/account";
import type { DictKey } from "@/lib/i18n/dictionary";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { activeRoles, pendingRoles, ROLE_HOME, type AppRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

import { LanguageToggle } from "./LanguageToggle";
import { Wordmark } from "./Wordmark";

export interface NavItem {
  to: NonNullable<LinkProps["to"]>;
  labelKey: DictKey;
  icon: LucideIcon;
  exact?: boolean;
}

export const ROLE_LABEL: Record<AppRole, DictKey> = {
  visitor: "roleVisitor",
  business: "roleBusiness",
  staff: "roleStaff",
  admin: "roleAdmin",
};

interface AppShellProps {
  role: AppRole;
  userId: string;
  items: NavItem[];
  /** Business and Admin also lay out for a laptop. */
  wide?: boolean;
  children: ReactNode;
}

export function AppShell({ role, userId, items, wide = false, children }: AppShellProps) {
  const { t, dir } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: profile } = useQuery(profileQueryOptions(userId));
  const { data: roles = [] } = useQuery(rolesQueryOptions(userId));
  const switchable = activeRoles(roles);
  const pending = pendingRoles(roles);
  const staffLook = role === "staff";

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  function switchRole(next: AppRole) {
    savePreferredRole(next);
    void navigate({ to: ROLE_HOME[next] });
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header
        className={cn(
          "sticky top-0 z-30 border-b print:hidden",
          staffLook ? "border-secondary bg-secondary text-secondary-foreground" : "bg-background/95 text-secondary backdrop-blur",
        )}
      >
        <div
          className={cn(
            "mx-auto grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5",
            wide ? "max-w-5xl" : "max-w-md",
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <Wordmark className="text-lg" />
            {role !== "visitor" && (
              <span className={cn("eyebrow truncate", staffLook ? "opacity-80" : "text-muted-foreground")}>
                {t(ROLE_LABEL[role])}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <LanguageToggle className="px-3" />
            <DropdownMenu dir={dir}>
              <DropdownMenuTrigger
                aria-label={t("accountMenu")}
                className="inline-flex size-11 items-center justify-center rounded-full border border-current/30 hover:bg-current/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CircleUserRound className="size-6" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 rounded-2xl p-2 text-base">
                <DropdownMenuLabel className="text-base">
                  <span className="block truncate font-bold">{profile?.display_name ?? "…"}</span>
                  <span className="mt-1 block text-sm font-normal text-muted-foreground">
                    {t("yourBeyondId")}
                  </span>
                  <bdi dir="ltr" className="block font-bold tracking-wider" data-testid="beyond-id">
                    {profile?.beyond_id ?? "…"}
                  </bdi>
                </DropdownMenuLabel>
                {switchable.length > 1 && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-sm font-normal text-muted-foreground">
                      {t("switchRole")}
                    </DropdownMenuLabel>
                    {switchable.map((r) => (
                      <DropdownMenuItem
                        key={r}
                        onSelect={() => switchRole(r)}
                        className={cn("min-h-11 text-base", r === role && "font-bold text-primary")}
                      >
                        {t(ROLE_LABEL[r])}
                      </DropdownMenuItem>
                    ))}
                  </>
                )}
                {pending.length > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild className="min-h-11 text-base">
                      <Link to="/pending">{t("requestsUnderReview")}</Link>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()} className="min-h-11 text-base">
                  {t("signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        {wide && (
          <nav aria-label={t("mainNav")} className="mx-auto hidden max-w-5xl gap-1 px-4 pb-2 md:flex">
            {items.map((item) => (
              <Link
                key={item.labelKey}
                to={item.to}
                activeOptions={{ exact: item.exact ?? false }}
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-semibold text-muted-foreground hover:bg-sand/60"
                activeProps={{ className: "bg-secondary text-secondary-foreground hover:bg-secondary" }}
              >
                <item.icon className="size-5 shrink-0" aria-hidden="true" />
                {t(item.labelKey)}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main className={cn("mx-auto w-full flex-1 px-4 pt-6 pb-28", wide ? "max-w-5xl md:pb-10" : "max-w-md")}>
        {children}
      </main>

      <nav
        aria-label={t("mainNav")}
        className={cn("fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur print:hidden", wide && "md:hidden")}
      >
        <div
          className={cn("mx-auto grid", wide ? "max-w-5xl" : "max-w-md")}
          style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        >
          {items.map((item) => (
            <Link
              key={item.labelKey}
              to={item.to}
              activeOptions={{ exact: item.exact ?? false }}
              className="relative flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 px-1 text-[0.8125rem] font-semibold text-muted-foreground"
              activeProps={{
                className:
                  "text-primary before:absolute before:top-0 before:h-0.5 before:w-10 before:rounded-full before:bg-primary",
              }}
            >
              <item.icon className="size-[1.375rem] shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span className="max-w-full truncate">{t(item.labelKey)}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
