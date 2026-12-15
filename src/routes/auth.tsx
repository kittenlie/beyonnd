import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";

import { LanguageToggle } from "@/components/beyond/LanguageToggle";
import { Wordmark } from "@/components/beyond/Wordmark";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import type { DictKey, Lang } from "@/lib/i18n/dictionary";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { requestedRole, SIGNUP_CHOICES, type SignupChoice } from "@/lib/roles";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signup" } =>
    s["mode"] === "signup" ? { mode: "signup" } : {},
  head: () => ({
    meta: [
      { title: "Sign in or create an account — BEYOND" },
      { name: "description", content: "Sign in to BEYOND or create your account to get a BEYOND ID and a digital passport." },
      { property: "og:title", content: "Sign in or create an account — BEYOND" },
      { property: "og:description", content: "Sign in to BEYOND or create your account to get a BEYOND ID and a digital passport." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const CHOICE_LABEL: Record<SignupChoice, DictKey> = {
  visitor: "choiceVisitor",
  business: "choiceBusiness",
  staff: "choiceStaff",
};

function errorKey(message: string): DictKey {
  const m = message.toLowerCase();
  if (typeof navigator !== "undefined" && !navigator.onLine) return "errOffline";
  if (m.includes("invalid login")) return "errInvalidLogin";
  if (m.includes("not confirmed")) return "errNotConfirmed";
  if (m.includes("already registered") || m.includes("already exists")) return "errExists";
  if (m.includes("failed to fetch") || m.includes("network")) return "errOffline";
  return "errGeneric";
}

function AuthPage() {
  const { mode } = Route.useSearch();
  const isSignup = mode === "signup";
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const formId = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isMinor, setIsMinor] = useState(false);
  const [choice, setChoice] = useState<SignupChoice>("visitor");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DictKey | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/home", replace: true });
    });
  }, [navigate]);

  useEffect(() => {
    setError(null);
  }, [isSignup]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !password || (isSignup && !displayName.trim())) {
      setError("errRequired");
      return;
    }
    if (isSignup && password.length < 8) {
      setError("errPassword");
      return;
    }
    setBusy(true);
    try {
      if (isSignup) {
        const request = requestedRole(choice);
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              display_name: displayName.trim(),
              language: lang,
              is_minor: isMinor,
              ...(request ? { requested_role: request } : {}),
            },
          },
        });
        if (signUpError) {
          setError(errorKey(signUpError.message));
        } else if (data.user && data.user.identities?.length === 0) {
          setError("errExists");
        } else if (data.session) {
          await navigate({ to: "/home", replace: true });
        } else {
          setSentTo(cleanEmail);
        }
      } else {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) {
          setError(errorKey(signInError.message));
        } else {
          const { data: profile } = await supabase
            .from("profiles")
            .select("language")
            .eq("id", data.user.id)
            .maybeSingle();
          if (profile?.language === "en" || profile?.language === "ar") setLang(profile.language);
          await navigate({ to: "/home", replace: true });
        }
      }
    } catch (caught) {
      setError(errorKey(caught instanceof Error ? caught.message : ""));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-4">
      <header className="flex items-center justify-between text-secondary">
        <Link to="/" aria-label="BEYOND" className="inline-flex min-h-11 items-center">
          <Wordmark className="text-lg" />
        </Link>
        <LanguageToggle />
      </header>

      <main className="flex-1 py-6">
        {sentTo ? (
          <div className="animate-card-in rounded-2xl border bg-card p-6" role="status">
            <span className="flex size-14 items-center justify-center rounded-full border-2 border-gold text-secondary">
              <MailCheck className="size-6" aria-hidden="true" />
            </span>
            <h1 className="mt-5 text-2xl font-extrabold text-secondary">{t("checkEmailTitle")}</h1>
            <p className="mt-3 text-foreground">
              {t("checkEmailBody", { email: "\u2068" + sentTo + "\u2069" })}
            </p>
            {requestedRole(choice) && (
              <p className="mt-3 text-muted-foreground">
                {t(choice === "business" ? "pendingBusiness" : "pendingStaff")}
              </p>
            )}
            <Link
              to="/auth"
              onClick={() => setSentTo(null)}
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90"
            >
              {t("signIn")}
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="animate-card-in space-y-5">
            <h1 className="text-2xl font-extrabold text-secondary">
              {t(isSignup ? "signUpTitle" : "signInTitle")}
            </h1>

            {isSignup && (
              <Field id={`${formId}-name`} label={t("displayName")}>
                <Input
                  id={`${formId}-name`}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  autoComplete="nickname"
                  maxLength={60}
                  className="h-12 rounded-xl bg-background text-base md:text-base"
                />
              </Field>
            )}

            <Field id={`${formId}-email`} label={t("email")}>
              <Input
                id={`${formId}-email`}
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="h-12 rounded-xl bg-background text-base md:text-base"
              />
            </Field>

            <Field id={`${formId}-password`} label={t("password")} hint={isSignup ? t("passwordHint") : undefined}>
              <Input
                id={`${formId}-password`}
                type="password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isSignup ? "new-password" : "current-password"}
                className="h-12 rounded-xl bg-background text-base md:text-base"
              />
            </Field>

            {isSignup && (
              <>
                <Choices<Lang>
                  legend={t("language")}
                  value={lang}
                  onChange={setLang}
                  columns
                  options={[
                    { value: "en", label: t("langEnglish") },
                    { value: "ar", label: t("langArabic") },
                  ]}
                />
                <Choices<"yes" | "no">
                  legend={t("under18")}
                  value={isMinor ? "yes" : "no"}
                  onChange={(v) => setIsMinor(v === "yes")}
                  columns
                  options={[
                    { value: "no", label: t("no") },
                    { value: "yes", label: t("yes") },
                  ]}
                />
                <Choices<SignupChoice>
                  legend={t("iAm")}
                  value={choice}
                  onChange={setChoice}
                  options={SIGNUP_CHOICES.map((c) => ({ value: c, label: t(CHOICE_LABEL[c]) }))}
                />
                {requestedRole(choice) && (
                  <p className="text-muted-foreground">{t("choiceReviewNote")}</p>
                )}
              </>
            )}

            {error && (
              <p role="alert" className="rounded-xl border border-destructive bg-background px-4 py-3 font-semibold text-destructive">
                {t(error)}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {busy ? t("working") : t(isSignup ? "signUp" : "signIn")}
            </button>

            {isSignup ? (
              <Link to="/auth" className="flex min-h-11 items-center justify-center font-semibold text-primary underline underline-offset-4">
                {t("toSignIn")}
              </Link>
            ) : (
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="flex min-h-11 items-center justify-center font-semibold text-primary underline underline-offset-4"
              >
                {t("toSignUp")}
              </Link>
            )}
          </form>
        )}
      </main>
    </div>
  );
}

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {children}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Choices<T extends string>({
  legend,
  value,
  onChange,
  options,
  columns = false,
}: {
  legend: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  columns?: boolean;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className={cn("grid gap-2", columns && "grid-cols-2")}>
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={cn(
                "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2 font-semibold has-focus-visible:ring-2 has-focus-visible:ring-ring",
                checked ? "border-primary bg-card text-primary" : "bg-background text-foreground",
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="size-5 shrink-0 accent-primary"
              />
              <span className="min-w-0">{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
