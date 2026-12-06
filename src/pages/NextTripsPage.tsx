import AppLanguageSelect from "@/components/AppLanguageSelect";
import { DEFAULT_LANGUAGE, supportedLanguage } from "@/i18n/language";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useEffect } from "react";
import { Compass, LogOut, Plus } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import TripCard from "@/components/TripCard";
import { useTrips } from "@/hooks/useTrips";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { clearTripDraft } from "@/lib/trip-form-draft";
import { Button } from "@/components/ui/button";
import { groupTrips } from "@/lib/trip-presentation";
import { localDateKey } from "@/lib/trips";

const tripSections = ["inProgress", "upcoming", "past"] as const;
const tripGrid = "grid gap-6 md:grid-cols-2 lg:grid-cols-3";
export default function NextTripsPage() {
  const { t, i18n } = useTranslation();
  const locale = supportedLanguage(i18n.language) ?? DEFAULT_LANGUAGE;
  const trips = useTrips();
  const today = localDateKey();
  const groups = groupTrips(trips.data ?? [], today);
  const { user, signOut } = useSupabaseAuth();
  useEffect(() => {
    if (!user || !trips.data) return;
    const key = `go-nomad:pending-trip:${user.id}`;
    const pending = sessionStorage.getItem(key);
    if (pending && trips.data.some((trip) => trip.id === pending)) {
      sessionStorage.removeItem(key);
      clearTripDraft(user.id);
    }
  }, [user, trips.data]);
  return <div className="min-h-screen bg-background pb-12 text-accent">
    <PageHeader title={t("common.myTrips")} showBack backTo="/" backLabel={t("common.backToHome")} rightAction={
      <div className="flex items-center"><AppLanguageSelect /><button onClick={() => void signOut()} aria-label={t("common.signOut")} className="flex h-11 w-11 items-center justify-center rounded-full text-accent hover:bg-terracotta-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta-dark"><LogOut className="h-5 w-5" aria-hidden="true" /></button></div>
    } />
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-terracotta-dark">{t("trips.yourPlans")}</p>
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("trips.yourNextAdventure")}</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-accent/80">{t("trips.reviewYourPlansOrStartA")}</p>
        </div>
        <Link to="/trip/new" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-terracotta-dark px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terracotta-dark"><Plus className="h-4 w-4" aria-hidden="true" />{t("common.createATrip")}</Link>
      </div>
      {trips.isLoading ? <div role="status"><p className="mb-4 text-sm">{t("trips.loadingTrips")}</p><div aria-hidden="true" className={tripGrid}>{[1, 2, 3].map((id) => <div key={id} className="h-96 animate-pulse rounded-2xl bg-terracotta-light motion-reduce:animate-none" />)}</div></div>
        : trips.isError ? <div role="alert" className="rounded-2xl border border-terracotta/20 bg-white p-6"><p>{t("trips.listFailed")}</p><Button className="mt-4 bg-terracotta-dark text-white hover:bg-accent" onClick={() => void trips.refetch()}>{t("common.tryAgain")}</Button></div>
        : !trips.data?.length ? <section className="flex min-h-80 flex-col items-center justify-center rounded-3xl border border-terracotta/15 bg-gradient-to-br from-white to-cream p-8 text-center">
          <Compass aria-hidden="true" className="mb-5 h-14 w-14 stroke-1 text-terracotta-dark" /><h3 className="text-xl font-semibold">{t("trips.readyToPlanATrip")}</h3><p className="mt-3 max-w-sm text-sm leading-relaxed">{t("trips.youHavenTSavedAnyTrips")}</p>
        </section>
        : <div className="space-y-10">
          {tripSections.map((section) => groups[section].length > 0 && (
            <section key={section} aria-labelledby={`trips-${section}`}>
              <h3 id={`trips-${section}`} className="mb-4 text-xl font-semibold">
                {t(`trips.sections.${section}`)}
              </h3>
              <ul className={`${tripGrid} items-start`}>
                {groups[section].map((trip, index) => (
                  <li key={trip.id} className="min-w-0">
                    <TripCard
                      trip={trip}
                      today={today}
                      locale={locale}
                      highlight={index === 0 && section !== "past" ? section : undefined}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>}
    </main>
  </div>;
}
