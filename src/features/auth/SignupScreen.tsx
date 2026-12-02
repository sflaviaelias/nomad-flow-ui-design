import { useTranslation } from "react-i18next";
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
  const { t, i18n } = useTranslation();
  const language = i18n.language === "pt-BR" ? "pt-BR" : "en";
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
    if (!nome.trim()) return setErro("auth.enterYourFullName");
    const emailField = e.currentTarget.elements.namedItem("signup-email") as HTMLInputElement;
    if (emailField.validity.typeMismatch || !email.trim() || !/\S+@\S+\.\S+/.test(email)) return setErro("auth.enterAValidEmailAddress");
    if (!validatePassword(senha)) return setErro("auth.useAtLeast8CharactersIncluding");
    if (senha !== senhaConfirma) return setErro("auth.thePasswordsDonTMatch");
    if (!dataNascimento) return setErro("auth.enterYourDateOfBirth");
    if (dataNascimento > format(new Date(), "yyyy-MM-dd")) return setErro("auth.dateOfBirthCanTBe");
    if (!pais) return setErro("auth.selectYourNationality");
    if (!profileTags.length) return setErro("auth.selectAtLeastOneTravelProfile");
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
    } catch { if (active.current) setErro("auth.weCouldnTCreateYourAccount"); }
    finally { locked.current = false; if (active.current) setLoading(false); }
  }
  if (pendingConfirmation) return <EntryLayout title={t("auth.checkYourEmail")} description={t("auth.confirmYourEmailToFinishSetting")}>
    <MailCheck aria-hidden="true" className="mb-5 h-9 w-9 stroke-[1.3] text-[#244956]" />
    <p role="status" className="mb-6 text-sm leading-relaxed">{t("auth.ifThisAddressCanBeRegistered")}</p>
    <HomeAction to="/auth/login" state={state} className="mb-3 w-full">{t("auth.signInAfterConfirming")}</HomeAction>
    <EntryButton onClick={() => setPendingConfirmation(false)} className="w-full border border-accent/30 bg-cream text-accent hover:bg-terracotta-light">{t("auth.backToSignUp")}</EntryButton>
    <Link to="/demo" className={`mt-5 flex min-h-11 items-center rounded-lg text-sm underline underline-offset-4 ${homeFocus}`}>{t("common.exploreTrips")}</Link>
  </EntryLayout>;
  return <EntryLayout title={t("auth.createYourAccount")} description={t("auth.saveYourTripsAndReturnTo")}>

    <form noValidate onSubmit={handleSubmit} aria-busy={loading || authLoading} aria-describedby={erro || sessionError ? "signup-error" : undefined} className="entry-fields space-y-5">
      <fieldset disabled={loading || authLoading} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block" htmlFor="signup-name">{t("auth.fullName")}<input id="signup-name" type="text" autoComplete="name" required value={nome} onChange={(e) => setNome(e.target.value)} className="mt-2" /></label>
          <label className="block" htmlFor="signup-email">{t("auth.email")}<input id="signup-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2" placeholder="you@example.com" /></label>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label className="block" htmlFor="signup-password">{t("auth.password")}</label><div className="relative mt-2"><input id="signup-password" type={showSenha ? "text" : "password"} autoComplete="new-password" required value={senha} onChange={(e) => setSenha(e.target.value)} aria-describedby="signup-password-help" className="entry-password" /><button type="button" aria-pressed={showSenha} aria-label={showSenha ? t("auth.hidePassword") : t("auth.showPassword")} onClick={() => setShowSenha(!showSenha)} className={`absolute right-1 top-0.5 flex h-11 w-11 items-center justify-center rounded-lg ${homeFocus}`}>{showSenha ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}</button></div></div>
          <label className="block" htmlFor="signup-password-confirm">{t("auth.confirmPassword")}<input id="signup-password-confirm" type="password" autoComplete="new-password" required value={senhaConfirma} onChange={(e) => setSenhaConfirma(e.target.value)} className="mt-2" /></label>
        </div>
        <p id="signup-password-help" className="text-xs leading-relaxed text-accent/85">{t("auth.useAtLeast8CharactersIncluding")}</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block" htmlFor="signup-birthdate">{t("auth.dateOfBirth")}<input id="signup-birthdate" type="date" required value={dataNascimento} onChange={(e) => setDataNascimento(e.target.value)} max={format(new Date(), "yyyy-MM-dd")} className="mt-2" autoComplete="bday" /></label>
          <label className="block">{t("auth.nationality")}<span className="mt-2 block"><CountrySelect language={language} value={pais} onChange={setPais} /></span></label>
        </div>
        <fieldset className="entry-tags"><legend className="mb-2 text-sm font-medium">{t("auth.travelProfile")}</legend><TravelProfileCheckboxes language={language} value={profileTags} onChange={setProfileTags} /></fieldset>
        <EntryButton type="submit" className="w-full">{loading ? t("auth.creatingAccount") : t("auth.createAccount")}</EntryButton>
      </fieldset>
      {authLoading && <p role="status" className="text-sm">{t("auth.checkingYourSession")}</p>}
      <EntryError id="signup-error" messageKey={erro || (sessionError ? "auth.weCouldnTCheckYourSession" : null)} />
    </form>
    <EntryAlternatives />
  </EntryLayout>;
}
