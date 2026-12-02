import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export default function ConfirmEmailPage() {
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
    <h1 className="text-xl font-semibold">Email confirmation</h1>
    {state === "loading" ? <p role="status">Checking your link…</p>
      : state === "ready" ? <><p>Your email is confirmed. You’re signed in.</p><Link to="/trips">Go to my trips</Link></>
      : <p role="alert">This link may have expired or already been used. If you’ve confirmed your email, sign in with your password.</p>}
    <Link className="block underline" to="/auth/login">Sign in with email and password</Link>
  </main>;
}
