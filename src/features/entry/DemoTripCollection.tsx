import { useTranslation } from "react-i18next";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import EntryLayout from "./EntryLayout";
import ExploreTripCard from "./ExploreTripCard";
import { demoTrips } from "./demo-trip";

const desktop = "(min-width: 1024px)";

export default function DemoTripCollection() {
  const { t } = useTranslation();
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
          {demoTrips.map((trip, index) => (
            <CarouselItem
              key={trip.slug}
              aria-roledescription={t("explore.slide")}
              className="basis-[86%] sm:basis-[58%] lg:pl-0"
              aria-label={t("common.numberOfTotal", { number: index + 1, total: demoTrips.length })}
            >
              <ExploreTripCard trip={trip} />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </EntryLayout>
  );
}
