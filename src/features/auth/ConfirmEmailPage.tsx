import AppLanguageSelect from "@/components/AppLanguageSelect";
import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export default function ConfirmEmailPage() {
  const { t } = useTranslation();
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const attempt = useRef<Promise<boolean>>();
  useEffect(() => {
    let active = true;
    attempt.current ??= (async () => {
      const url = new URL(window.location.href);
      const hash = new URLSearchParams(url.hash.slice(1));
      if (url.searchParams.has("error") || hash.has("error")) return false;
      const { data, error } = await supabase.auth.getSession();
      if (data.session) return true; // O SDK já processou o retorno implícito/PKCE.
      if (error) return false;
      const code = url.searchParams.get("code");
      if (!code) return false;
      const result = await supabase.auth.exchangeCodeForSession(code);
      return !result.error && !!result.data.session;
    })().catch(() => false);
    attempt.current.then((confirmed) => {
      // Remove tokens/códigos da barra de endereço sem registrá-los em logs.
      window.history.replaceState(null, "", window.location.pathname);
      if (active) setState(confirmed ? "ready" : "error");
    });
    return () => { active = false; };
  }, []);
  return <main className="max-w-md mx-auto p-6 space-y-4">
    <AppLanguageSelect />
    <h1 className="text-xl font-semibold">{t("auth.emailConfirmation")}</h1>
    {state === "loading" ? <p role="status">{t("auth.checkingYourLink")}</p>
      : state === "ready" ? <><p>{t("auth.yourEmailIsConfirmedYouRe")}</p><Link to="/trips">{t("auth.goToMyTrips")}</Link></>
      : <p role="alert">{t("auth.thisLinkMayHaveExpiredOr")}</p>}
    <Link className="block underline" to="/auth/login">{t("auth.signInWithEmailAndPassword")}</Link>
  </main>;
}
