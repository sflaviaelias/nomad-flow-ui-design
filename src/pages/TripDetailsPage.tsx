import AppLanguageSelect from "@/components/AppLanguageSelect";
import { DEFAULT_LANGUAGE, supportedLanguage } from "@/i18n/language";
import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import DeleteTripButton from "@/components/DeleteTripButton";
import TripForm from "@/components/TripForm";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { CalendarDays, Clock3, MapPin, NotebookPen, Wallet } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import TripCover from "@/components/TripCover";
import { useTripOrigin } from "@/components/TripNavigationLayout";
import { useTrip } from "@/hooks/useTrips";
import { Button } from "@/components/ui/button";
import { tripBudget, tripDate, tripDuration, tripStatus } from "@/lib/trip-presentation";
export default function TripDetailsPage() {
  const { t, i18n } = useTranslation();
  const locale = supportedLanguage(i18n.language) ?? DEFAULT_LANGUAGE;
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const { tripId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const origin = useTripOrigin();
  const heading = useRef<HTMLHeadingElement>(null);
  const trip = useTrip(tripId);
  useEffect(() => { heading.current?.focus(); }, [location.key]);

  const cameFromList = origin.current?.tripId === tripId && origin.current?.entryKey === location.state?.tripListEntry
    && !!location.state?.tripListEntry;
  const data = trip.data;
  const status = data && tripStatus(data.start_date, data.end_date, undefined, locale);
  return <div className="min-h-screen bg-background pb-12 text-accent">
    <PageHeader title={t("trips.tripDetails")} titleRef={heading} titleClassName="text-accent" onBack={cameFromList ? () => navigate(-1) : undefined} rightAction={<AppLanguageSelect />} showBack backTo="/trips" backLabel={t("trips.backToMyTrips")} />
    <main className="mx-auto max-w-6xl px-5 py-6 sm:px-8 sm:py-8">
      {trip.isLoading ? <div role="status"><p className="mb-4">{t("trips.loadingTrip")}</p><div aria-hidden="true" className="h-80 animate-pulse rounded-3xl bg-terracotta-light motion-reduce:animate-none" /></div>
        : trip.isError ? <div role="alert" className="rounded-2xl border border-terracotta/20 bg-white p-6"><p>{t("trips.detailFailed")}</p><Button className="mt-4 bg-terracotta-dark text-white hover:bg-accent" onClick={() => void trip.refetch()}>{t("common.tryAgain")}</Button></div>
        : !data ? <section className="rounded-3xl bg-cream p-10 text-center"><MapPin aria-hidden="true" className="mx-auto mb-4 h-10 w-10 text-terracotta-dark" /><p>{t("trips.thisTripCouldnTBeFound")}</p></section>
        : editing ? <section className="mx-auto max-w-xl"><h2 className="text-2xl font-semibold">{t("trips.editTrip")}</h2>
          <TripForm key={data.id} trip={data} onCancel={() => setEditing(false)} onSaved={() => { setEditing(false); setSaved(true); }} />
        </section> : <article>
          {saved && <p role="status" className="mb-4">{t("trips.tripUpdated")}</p>}
          <Button className="mb-4" onClick={() => { setSaved(false); setEditing(true); }}>{t("trips.editTrip")}</Button>
          <DeleteTripButton key={data.id} trip={data} />
          <div className="overflow-hidden rounded-3xl border border-terracotta/10 shadow-soft"><TripCover tripId={data.id} destination={data.destination} hero /></div>
          <div className="grid items-start gap-6 pt-7 lg:grid-cols-[1fr_20rem] lg:gap-10">
            <div className="min-w-0 space-y-7">
              <div><div className="mb-4 flex flex-wrap items-center gap-3"><span className={`rounded-full px-3 py-1.5 text-xs font-medium ${status.className}`}>{status.label}</span><span className="inline-flex items-center gap-1.5 text-xs text-accent/80"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" />{tripDuration(data.start_date, data.end_date, locale)}</span></div>
                <h2 className="break-words text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{data.destination}</h2><p className="mt-3 text-sm leading-relaxed text-accent/80">{t("trips.yourPlansForThisDestination")}</p></div>
              <section aria-label={t("trips.travelDates")} className="rounded-2xl border border-terracotta/10 bg-white p-6"><h3 className="mb-5 flex items-center gap-2 text-base font-semibold"><CalendarDays aria-hidden="true" className="h-5 w-5 text-terracotta-dark" />{t("trips.tripDates")}</h3>
                <dl className="grid gap-5 sm:grid-cols-2"><div><dt className="text-xs text-accent/80">{t("trips.startDate")}</dt><dd className="mt-1 text-sm font-semibold"><time dateTime={data.start_date}>{tripDate(data.start_date, locale)}</time></dd></div><div><dt className="text-xs text-accent/80">{t("trips.endDate")}</dt><dd className="mt-1 text-sm font-semibold"><time dateTime={data.end_date}>{tripDate(data.end_date, locale)}</time></dd></div></dl>
              </section>
              {data.notes && <section className="rounded-2xl border border-terracotta/10 bg-white p-6"><h3 className="mb-3 flex items-center gap-2 font-semibold"><NotebookPen aria-hidden="true" className="h-5 w-5 text-terracotta-dark" />{t("trips.yourNotes")}</h3><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{data.notes}</p></section>}
              {Array.isArray(data.checklist) && data.checklist.length > 0 && <section className="rounded-2xl border border-terracotta/10 bg-white p-6"><h3 className="mb-3 font-semibold">{t("trips.checklist")}</h3><ul className="list-inside list-disc space-y-2 text-sm">{data.checklist.map((item, index) => <li className="break-words" key={index}>{typeof item === "string" ? item : JSON.stringify(item)}</li>)}</ul></section>}
            </div>
            <aside className="rounded-2xl border border-terracotta/20 bg-cream p-6 lg:sticky lg:top-6" aria-label={t("trips.tripBudget")}>
              <Wallet aria-hidden="true" className="mb-4 h-6 w-6 text-terracotta-dark" /><h3 className="text-sm font-medium">{t("trips.plannedBudget")}</h3><p className="mt-2 break-words text-3xl font-semibold tracking-tight">{tripBudget(data.budget, data.currency, locale)}</p><p className="mt-3 text-xs leading-relaxed text-accent/80">{data.budget === null ? t("trips.noBudgetHasBeenSetFor") : t("trips.totalPlannedForThisTrip")}</p>
              <div className="mt-6 border-t border-terracotta/15 pt-4 text-xs text-accent/80">{tripDuration(data.start_date, data.end_date, locale)}</div>
            </aside>
          </div>
        </article>}
    </main>
  </div>;
}
