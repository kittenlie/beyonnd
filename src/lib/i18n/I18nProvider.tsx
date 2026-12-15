import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { dictionaries, type DictKey, type Lang } from "./dictionary";

const STORAGE_KEY = "beyond_lang";

interface I18nValue {
  lang: Lang;
  dir: "ltr" | "rtl";
  /** False until the saved language has been read in the browser. */
  ready: boolean;
  /** True once a language has been chosen on this device. */
  chosen: boolean;
  setLang: (lang: Lang) => void;
  t: (key: DictKey, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function translate(lang: Lang, key: DictKey, vars?: Record<string, string | number>) {
  // A screen can update a moment before the text list does; never let a missing entry blank the page.
  let text: string = dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  // The server cannot know the saved language, so it renders English and the browser switches after load.
  const [lang, setLangState] = useState<Lang>("en");
  const [ready, setReady] = useState(false);
  const [chosen, setChosen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "ar") {
        setLangState(saved);
        setChosen(true);
      }
    } catch {
      // Storage blocked: stay on the default language.
    }
    setReady(true);
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    setChosen(true);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage blocked: the choice lasts for this visit only.
    }
  }, []);

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      ready,
      chosen,
      setLang,
      t: (key, vars) => translate(lang, key, vars),
    }),
    [lang, ready, chosen, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}
