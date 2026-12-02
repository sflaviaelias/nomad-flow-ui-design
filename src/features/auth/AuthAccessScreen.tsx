import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Compass } from "lucide-react";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { HomeAction, homeFocus } from "@/features/home/HomeAction";
import EntryLayout from "@/features/entry/EntryLayout";
import { safeAuthReturn } from "./return-path";

export default function AuthAccessScreen() {
  const { t } = useTranslation();
  const { user, loading } = useSupabaseAuth();
  const { state } = useLocation();
  return <EntryLayout title={t("auth.welcomeToGoNomad")} description={t("auth.browseItinerariesOrSignInTo")}>
    <Compass aria-hidden="true" className="mb-5 h-8 w-8 stroke-[1.3] text-[#244956]" />
    <h2 className="mb-2 text-xl font-semibold">{t("auth.getStarted")}</h2>
    <div className="grid gap-3" aria-busy={loading}>
      <HomeAction to="/demo" className="w-full">{t("common.exploreTrips")}<ArrowUpRight aria-hidden="true" className="h-4 w-4" /></HomeAction>
      <p className="mb-2 text-center text-xs leading-relaxed text-accent/80">{t("auth.noAccountNeeded")}</p>
      {loading ? <p role="status" className="py-3 text-sm">{t("auth.checkingYourSession")}</p> : user ? <HomeAction secondary to={safeAuthReturn(state)}>{t("auth.continueToMyAccount")}</HomeAction> : <><HomeAction secondary to="/auth/login" state={state}>{t("common.signIn")}</HomeAction><HomeAction secondary to="/auth/signup" state={state}>{t("common.createAnAccount")}</HomeAction></>}
    </div>
    <Link to="/onboarding" className={`mt-6 inline-flex min-h-11 items-center rounded-lg text-sm font-medium underline underline-offset-4 ${homeFocus}`}>{t("auth.howGoNomadWorks")}</Link>
  </EntryLayout>;
}
