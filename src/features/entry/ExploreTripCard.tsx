import { useId } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { homeFocus } from "@/features/home/HomeAction";
import { DEFAULT_LANGUAGE, supportedLanguage } from "@/i18n/language";
import { tripDuration } from "@/lib/trip-presentation";
import { GuestDestinationImage, GuestPhotoCredit } from "./GuestDestinationImage";
import { guestDestinationPhotos } from "./guest-destination-photos";
import { demoTripDates, type DemoTrip } from "./demo-trip";

export default function ExploreTripCard({ trip, heading: Heading = "h2" }: { trip: DemoTrip; heading?: "h2" | "h3" }) {
  const titleId = useId();
  const { t, i18n } = useTranslation();
  const locale = supportedLanguage(i18n.language) ?? DEFAULT_LANGUAGE;
  const { startDate, endDate } = demoTripDates(trip);
  const photo = guestDestinationPhotos[trip.stops[0].slug];

  return (
    <Card className="flex h-full flex-col overflow-hidden rounded-2xl border-accent/15 bg-background text-accent">
      <Link
        to={`/demo/${trip.slug}`}
        aria-labelledby={titleId}
        className={`flex flex-1 flex-col rounded-t-2xl hover:bg-cream ${homeFocus} focus-visible:outline-offset-[-3px]`}
      >
        <GuestDestinationImage photo={photo} />
        <CardContent className="flex flex-1 flex-col gap-3 p-5">
          <Heading id={titleId} className="flex items-start justify-between gap-2 text-xl font-semibold">
            {t(`explore.itineraries.${trip.slug}.title`)}
            <ArrowUpRight aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-terra-800" />
          </Heading>
          <p className="text-sm leading-relaxed">{t(`explore.itineraries.${trip.slug}.description`)}</p>
          <p className="mt-auto flex items-start gap-2 text-sm font-medium">
            <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-terra-800" />
            {trip.stops.map((stop) => t(`explore.stops.${stop.slug}.city`)).join(" · ")}
          </p>
          <p className="flex items-center gap-2 text-sm">
            <CalendarDays aria-hidden="true" className="h-4 w-4 text-terra-800" />
            {tripDuration(startDate, endDate, locale)}
          </p>
        </CardContent>
      </Link>
      <div className="border-t border-accent/10 px-5 py-3">
        <GuestPhotoCredit photo={photo} />
      </div>
    </Card>
  );
}
