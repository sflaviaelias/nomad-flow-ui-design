import { DEFAULT_LANGUAGE, supportedLanguage } from "@/i18n/language";
import { useTranslation } from "react-i18next";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { homeFocus } from "@/features/home/HomeAction";
import { tripDuration } from "@/lib/trip-presentation";
import { GuestDestinationImage, GuestPhotoCredit } from "./GuestDestinationImage";
import { guestDestinationPhotos } from "./guest-destination-photos";
import EntryLayout from "./EntryLayout";
import { demoTripDates, demoTrips } from "./demo-trip";

const desktop = "(min-width: 1024px)";

export default function DemoTripCollection() {
  const { t, i18n } = useTranslation();
  const locale = supportedLanguage(i18n.language) ?? DEFAULT_LANGUAGE;
  return (
    <EntryLayout
      wide
      title={t("common.exploreTrips")}
      eyebrow={t("explore.exploreMode")}
      description={t("explore.browseItinerariesForIdeasTheseTrips")}
    >
      <Carousel
        opts={{ align: "start", breakpoints: { [desktop]: { active: false } } }}
        aria-label={t("explore.tripItineraries")}
        aria-roledescription={t("explore.carousel")}
      >
        <div className="mb-4 flex justify-end gap-2 lg:hidden">
          <CarouselPrevious
            className="static h-11 w-11 translate-y-0"
            aria-label={t("explore.previousTrip")}
          />
          <CarouselNext
            className="static h-11 w-11 translate-y-0"
            aria-label={t("explore.nextTrip")}
          />
        </div>
        <CarouselContent className="touch-pan-y py-1 lg:ml-0 lg:grid lg:grid-cols-3 lg:gap-4">
          {demoTrips.map((trip, index) => {
            const { startDate, endDate } = demoTripDates(trip);
            const photo = guestDestinationPhotos[trip.stops[0].slug];
            return (
              <CarouselItem
                key={trip.slug}
                aria-roledescription={t("explore.slide")}
                className="basis-[86%] sm:basis-[58%] lg:pl-0"
                aria-label={t("common.numberOfTotal", { number: index + 1, total: demoTrips.length })}
              >
                <Card className="flex h-full flex-col overflow-hidden rounded-2xl border-accent/15 bg-background text-accent">
                  <Link
                    to={`/demo/${trip.slug}`}
                    aria-labelledby={`demo-title-${trip.slug}`}
                    className={`flex flex-1 flex-col rounded-t-2xl hover:bg-cream ${homeFocus} focus-visible:outline-offset-[-3px]`}
                  >
                    <GuestDestinationImage photo={photo} />
                    <CardContent className="flex flex-1 flex-col gap-3 p-5">
                      <h2 id={`demo-title-${trip.slug}`} className="flex items-start justify-between gap-2 text-xl font-semibold">
                        {t(`explore.itineraries.${trip.slug}.title`)}
                        <ArrowUpRight aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-terra-800" />
                      </h2>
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
              </CarouselItem>
            );
          })}
        </CarouselContent>
      </Carousel>
    </EntryLayout>
  );
}
