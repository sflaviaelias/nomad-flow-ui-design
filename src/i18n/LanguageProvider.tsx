import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { readProfilePreferences, updateProfilePreferences } from "@/lib/profile-preferences";
import i18n from "./config";
import { DEFAULT_LANGUAGE, hasPendingLanguage, markPendingLanguage, readLanguage, saveLanguage, supportedLanguage, type AppLanguage } from "./language";
import { LanguageContext } from "./language-context";

export default function LanguageProvider({ children }: { children: ReactNode }) {
  const { user } = useSupabaseAuth();
  const userId = user?.id;
  const [language, setLanguage] = useState(() => readLanguage(userId) ?? readLanguage() ?? DEFAULT_LANGUAGE);
  const [status, setStatus] = useState<"syncFailed" | "storageFailed" | null>(null);
  const [saving, setSaving] = useState(false);
  const active = useRef(false);
  const changed = useRef(false);
  const locked = useRef(false);

  useLayoutEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  useLayoutEffect(() => {
    document.documentElement.lang = language;
    void i18n.changeLanguage(language);
  }, [language]);

  useEffect(() => {
    if (!userId) return;
    if (readLanguage(userId) && hasPendingLanguage(userId)) {
      setStatus("syncFailed");
      return;
    }
    let current = true;
    readProfilePreferences(userId).then((prefs) => {
      const remote = supportedLanguage(prefs.language);
      if (!current || changed.current || !remote) return;
      saveLanguage(remote, userId);
      setLanguage(remote);
    }).catch(() => {
      if (current && !changed.current) setStatus("syncFailed");
    });
    return () => { current = false; };
  }, [userId]);

  async function selectLanguage(next: AppLanguage) {
    if (locked.current) return;
    changed.current = true;
    setLanguage(next);
    const stored = saveLanguage(next, userId);
    setStatus(stored ? null : "storageFailed");
    if (!userId) return;
    if (stored) markPendingLanguage(userId, true);
    locked.current = true;
    setSaving(true);
    try {
      await updateProfilePreferences(userId, { language: next }, () => active.current);
      if (active.current) {
        markPendingLanguage(userId, false);
        setStatus(null);
      }
    } catch {
      if (active.current) setStatus(stored ? "syncFailed" : "storageFailed");
    } finally {
      locked.current = false;
      if (active.current) setSaving(false);
    }
  }

  return <LanguageContext.Provider value={{ language, selectLanguage, status, saving }}>
    {children}
  </LanguageContext.Provider>;
}
