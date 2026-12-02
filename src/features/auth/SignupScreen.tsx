import { useState, useEffect, useRef, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import CountrySelect from "@/components/CountrySelect";
import TravelProfileCheckboxes from "@/features/profile/TravelProfileCheckboxes";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import EntryLayout from "@/features/entry/EntryLayout";
import { EntryAlternatives, EntryButton, EntryError } from "@/features/entry/EntryControls";
import { HomeAction, homeFocus } from "@/features/home/HomeAction";
import { safeAuthReturn } from "./return-path";

function validatePassword(pwd: string) {
  return pwd.length >= 8 && /[A-Za-z]/.test(pwd) && /\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd);
}
export default function SignupScreen() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const returnTo = safeAuthReturn(state);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [senhaConfirma, setSenhaConfirma] = useState("");
  const [showSenha, setShowSenha] = useState(false);
  const [dataNascimento, setDataNascimento] = useState("");
  const [pais, setPais] = useState("");
  const [profileTags, setProfileTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState(false);
  const locked = useRef(false);
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  const { user, loading: authLoading, error: sessionError } = useSupabaseAuth();
  useEffect(() => { if (user) navigate(returnTo, { replace: true }); }, [user, navigate, returnTo]);
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (locked.current || authLoading) return;
    setErro(null);
    if (!nome.trim()) return setErro("Enter your full name.");
    const emailField = e.currentTarget.elements.namedItem("signup-email") as HTMLInputElement;
    if (emailField.validity.typeMismatch || !email.trim() || !/\S+@\S+\.\S+/.test(email)) return setErro("Enter a valid email address.");
    if (!validatePassword(senha)) return setErro("Use at least 8 characters, including a letter, a number, and a symbol.");
    if (senha !== senhaConfirma) return setErro("The passwords don’t match.");
    if (!dataNascimento) return setErro("Enter your date of birth.");
    if (dataNascimento > format(new Date(), "yyyy-MM-dd")) return setErro("Date of birth can’t be in the future.");
    if (!pais) return setErro("Select your nationality.");
    if (!profileTags.length) return setErro("Select at least one travel profile.");
    locked.current = true; setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(), password: senha,
        options: { data: { name: nome.trim(), birthdate: dataNascimento, country: pais, travel_profiles: profileTags }, emailRedirectTo: `${window.location.origin}/auth/confirm` },
      });
      if (!active.current) return;
      if (error) throw error;
      if (data.session) navigate(returnTo, { replace: true });
      else setPendingConfirmation(true);
      setSenha(""); setSenhaConfirma("");
    } catch { if (active.current) setErro("We couldn’t create your account. Check your details and try again."); }
    finally { locked.current = false; if (active.current) setLoading(false); }
  }
  if (pendingConfirmation) return <EntryLayout title="Check your email" description="Confirm your email to finish setting up your account.">
    <MailCheck aria-hidden="true" className="mb-5 h-9 w-9 stroke-[1.3] text-[#244956]" />
    <p role="status" className="mb-6 text-sm leading-relaxed">If this address can be registered, we’ll send a confirmation link. Check your inbox and spam folder. If you already have an account, try signing in.</p>
    <HomeAction to="/auth/login" state={state} className="mb-3 w-full">Sign in after confirming</HomeAction>
    <EntryButton onClick={() => setPendingConfirmation(false)} className="w-full border border-accent/30 bg-cream text-accent hover:bg-terracotta-light">Back to sign up</EntryButton>
    <Link to="/demo" className={`mt-5 flex min-h-11 items-center rounded-lg text-sm underline underline-offset-4 ${homeFocus}`}>Explore trips</Link>
  </EntryLayout>;
  return <EntryLayout title="Create your account" description="Save your trips and return to your plans whenever you need them.">

    <form noValidate onSubmit={handleSubmit} aria-busy={loading || authLoading} aria-describedby={erro || sessionError ? "signup-error" : undefined} className="entry-fields space-y-5">
      <fieldset disabled={loading || authLoading} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block" htmlFor="signup-name">Full name<input id="signup-name" type="text" autoComplete="name" required value={nome} onChange={(e) => setNome(e.target.value)} className="mt-2" /></label>
          <label className="block" htmlFor="signup-email">Email<input id="signup-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2" placeholder="you@example.com" /></label>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label className="block" htmlFor="signup-password">Password</label><div className="relative mt-2"><input id="signup-password" type={showSenha ? "text" : "password"} autoComplete="new-password" required value={senha} onChange={(e) => setSenha(e.target.value)} aria-describedby="signup-password-help" className="entry-password" /><button type="button" aria-pressed={showSenha} aria-label={showSenha ? "Hide password" : "Show password"} onClick={() => setShowSenha(!showSenha)} className={`absolute right-1 top-0.5 flex h-11 w-11 items-center justify-center rounded-lg ${homeFocus}`}>{showSenha ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}</button></div></div>
          <label className="block" htmlFor="signup-password-confirm">Confirm password<input id="signup-password-confirm" type="password" autoComplete="new-password" required value={senhaConfirma} onChange={(e) => setSenhaConfirma(e.target.value)} className="mt-2" /></label>
        </div>
        <p id="signup-password-help" className="text-xs leading-relaxed text-accent/85">Use at least 8 characters, including a letter, a number, and a symbol.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block" htmlFor="signup-birthdate">Date of birth<input id="signup-birthdate" type="date" required value={dataNascimento} onChange={(e) => setDataNascimento(e.target.value)} max={format(new Date(), "yyyy-MM-dd")} className="mt-2" autoComplete="bday" /></label>
          <label className="block">Nationality<span className="mt-2 block"><CountrySelect language="en" value={pais} onChange={setPais} /></span></label>
        </div>
        <fieldset className="entry-tags"><legend className="mb-2 text-sm font-medium">Travel profile</legend><TravelProfileCheckboxes language="en" value={profileTags} onChange={setProfileTags} /></fieldset>
        <EntryButton type="submit" className="w-full">{loading ? "Creating account…" : "Create account"}</EntryButton>
      </fieldset>
      {authLoading && <p role="status" className="text-sm">Checking your session…</p>}
      <EntryError id="signup-error" message={erro || (sessionError ? "We couldn’t check your session. Try again." : null)} />
    </form>
    <EntryAlternatives />
  </EntryLayout>;
}
