import type { MouseEventHandler } from "react";
import { ArrowRight, CalendarDays, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import TripCover from "@/components/TripCover";
import type { AppLanguage } from "@/i18n/language";
import { tripBudget, tripDate, tripDuration, tripStatus } from "@/lib/trip-presentation";
import type { Trip } from "@/lib/trips";

type TripCardProps = {
  trip: Trip;
  locale: AppLanguage;
  today: string;
  highlight?: "inProgress" | "upcoming";
  detailLinkId?: string;
  originKey?: string;
  onOpen?: MouseEventHandler<HTMLAnchorElement>;
};

export default function TripCard({ trip, locale, today, highlight, detailLinkId, originKey, onOpen }: TripCardProps) {
  const { t } = useTranslation();
  const status = tripStatus(trip.start_date, trip.end_date, today, locale);
  const detailPath = `/trip/${trip.id}`;

  return (
    <article className={`overflow-hidden rounded-2xl border bg-white shadow-soft ${highlight ? "border-terracotta-dark" : "border-terracotta/10"}`}>
      <TripCover tripId={trip.id} destination={trip.destination} />
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${highlight ? "bg-accent text-white" : status.className}`}>
            {highlight ? t(`trips.highlights.${highlight}`) : status.label}
          </span>
          <span className="text-xs text-accent/80">{tripDuration(trip.start_date, trip.end_date, locale)}</span>
        </div>
        <h4 className="break-words text-2xl font-semibold leading-tight tracking-tight">
          {trip.destination}
        </h4>
        <p className="flex items-start gap-2 text-xs leading-relaxed text-accent/80">
          <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-dark" aria-hidden="true" />
          <span>
            <time dateTime={trip.start_date}>{tripDate(trip.start_date, locale)}</time><br />
            {t("common.dateTo")} <time dateTime={trip.end_date}>{tripDate(trip.end_date, locale)}</time>
          </span>
        </p>
        <div className="flex items-center justify-between gap-3 border-t border-terracotta/10 pt-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs text-accent/80">
              <Wallet aria-hidden="true" className="h-3.5 w-3.5" />{t("trips.budget")}
            </p>
            <p className="mt-1 break-words text-base font-semibold">{tripBudget(trip.budget, trip.currency, locale)}</p>
          </div>
          <Link id={detailLinkId} to={detailPath} state={originKey ? { tripListEntry: originKey } : undefined} onClick={onOpen} aria-label={t("trips.viewDestinationDetails", { destination: trip.destination })} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-terracotta-dark hover:bg-terracotta-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-terracotta-dark">
            {t("trips.viewTrip")}<ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
