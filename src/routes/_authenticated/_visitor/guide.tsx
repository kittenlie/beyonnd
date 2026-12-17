import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, Bot, Compass, MapPin, Send, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";

import { cardClass, inputClass } from "@/components/beyond/Fields";
import { RouteError } from "@/components/beyond/RouteStates";
import { askBeyondGuide } from "@/lib/guide.functions";
import { useI18n } from "@/lib/i18n/I18nProvider";

export const Route = createFileRoute("/_authenticated/_visitor/guide")({
  head: () => ({
    meta: [
      { title: "BEYOND Guide" },
      { name: "description", content: "Ask BEYOND Guide about verified places, businesses and opportunities in Al Dhafra." },
      { property: "og:title", content: "BEYOND Guide" },
      { property: "og:description", content: "Ask BEYOND Guide about verified places, businesses and opportunities in Al Dhafra." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GuidePage,
  errorComponent: RouteError,
});

type Message = { role: "user" | "assistant"; text: string };

function GuidePage() {
  const { lang, t } = useI18n();
  const askGuide = useServerFn(askBeyondGuide);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const send = useMutation({
    mutationFn: (text: string) => askGuide({ data: { question: text, lang } }),
    onSuccess: (result) => setMessages((items) => [...items, { role: "assistant", text: result.status === "ok" ? result.answer : t("guideUnavailable") }]),
    onError: () => setMessages((items) => [...items, { role: "assistant", text: t("guideError") }]),
  });
  const prompts = [t("guidePromptLiwa"), t("guidePromptBusinesses"), t("guidePromptGuide")];

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 2 || send.isPending) return;
    setMessages((items) => [...items, { role: "user", text: trimmed }]);
    setQuestion("");
    send.mutate(trimmed);
  }

  return <div className="mx-auto flex min-h-[70dvh] max-w-2xl flex-col gap-6">
    <header className="rounded-3xl bg-secondary p-6 text-secondary-foreground">
      <div className="flex items-center gap-3"><span className="flex size-12 items-center justify-center rounded-2xl border border-gold/60 bg-background/10"><Sparkles className="size-6 text-gold" /></span><div><p className="eyebrow text-gold">{t("guideKicker")}</p><h1 className="mt-1 text-2xl font-extrabold">{t("guideTitle")}</h1></div></div>
      <p className="mt-4 max-w-lg text-sm leading-relaxed text-secondary-foreground/80">{t("guideIntro")}</p>
    </header>

    <div className="flex-1 space-y-4" aria-live="polite">
      {messages.length === 0 ? <div className={`${cardClass} space-y-4`}><div className="flex items-center gap-2 text-secondary"><Bot className="size-5" /><h2 className="font-extrabold">{t("guidePromptHeading")}</h2></div><div className="grid gap-2">{prompts.map((prompt) => <button key={prompt} type="button" onClick={() => { setQuestion(prompt); }} className="min-h-12 rounded-2xl border bg-background px-4 text-start text-sm font-semibold hover:bg-sand/50">{prompt}</button>)}</div></div> : messages.map((message, index) => <div key={`${message.role}-${index}`} className={`max-w-[90%] rounded-2xl p-4 text-sm leading-relaxed ${message.role === "user" ? "ms-auto bg-secondary text-secondary-foreground" : "me-auto border bg-card text-foreground shadow-soft"}`}><p className="mb-1 text-[10px] font-bold uppercase tracking-wider opacity-65">{message.role === "user" ? t("guideYou") : t("guideTitle")}</p><p className="whitespace-pre-wrap">{message.text}</p></div>)}
      {send.isPending && <div className="me-auto flex items-center gap-2 rounded-2xl border bg-card px-4 py-3 text-sm text-muted-foreground"><Sparkles className="size-4 animate-pulse" />{t("guideThinking")}</div>}
    </div>

    <form onSubmit={submit} className="sticky bottom-20 rounded-3xl border bg-background/95 p-2 shadow-lift backdrop-blur md:bottom-3">
      <label className="sr-only" htmlFor="guide-question">{t("guideQuestionLabel")}</label>
      <div className="flex items-center gap-2"><input id="guide-question" value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={500} placeholder={t("guidePlaceholder")} className={`${inputClass} mt-0 min-w-0 flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0`} /><button type="submit" disabled={question.trim().length < 2 || send.isPending} aria-label={t("guideSend")} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"><Send className="size-5" /></button></div>
    </form>
    <div className="flex flex-wrap gap-3 text-xs text-muted-foreground"><Link to="/businesses" className="inline-flex min-h-10 items-center gap-1 font-bold"><MapPin className="size-4" />{t("guideBrowseBusinesses")}<ArrowUpRight className="size-3" /></Link><Link to="/discover" className="inline-flex min-h-10 items-center gap-1 font-bold"><Compass className="size-4" />{t("guideExploreDestinations")}<ArrowUpRight className="size-3" /></Link></div>
    <p className="text-xs leading-relaxed text-muted-foreground">{t("guideDisclaimer")}</p>
  </div>;
}
