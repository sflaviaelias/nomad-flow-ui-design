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
import EntryLayout from "./EntryLayout";
import { demoTripDates, demoTrips } from "./demo-trip";

const desktop = "(min-width: 1024px)";

export default function DemoTripCollection() {
  return (
    <EntryLayout
      wide
      title="Viagens de exemplo"
      eyebrow="Demonstração · Somente leitura"
      description="Explore três roteiros fictícios. Escolha uma viagem para ver suas datas, orçamento e roteiro."
    >
      <Carousel
        opts={{ align: "start", breakpoints: { [desktop]: { active: false } } }}
        aria-label="Viagens de exemplo"
      >
        <div className="mb-4 flex justify-end gap-2 lg:hidden">
          <CarouselPrevious
            className="static h-11 w-11 translate-y-0"
            aria-label="Viagem anterior"
          />
          <CarouselNext
            className="static h-11 w-11 translate-y-0"
            aria-label="Próxima viagem"
          />
        </div>
        <CarouselContent className="touch-pan-y py-1 lg:ml-0 lg:grid lg:grid-cols-3 lg:gap-4">
          {demoTrips.map((trip, index) => {
            const { startDate, endDate } = demoTripDates(trip);
            return (
              <CarouselItem
                key={trip.slug}
                className="basis-[86%] sm:basis-[58%] lg:pl-0"
                aria-label={`${index + 1} de ${demoTrips.length}`}
              >
                <Card className="h-full rounded-2xl border-accent/15 bg-cream text-accent">
                  <Link
                    to={`/demo/${trip.slug}`}
                    aria-labelledby={`demo-title-${trip.slug}`}
                    className={`block h-full rounded-2xl hover:bg-white/60 ${homeFocus} focus-visible:outline-offset-[-3px]`}
                  >
                    <CardContent className="flex h-full flex-col gap-4 p-5">
                      <h2 id={`demo-title-${trip.slug}`} lang="en" className="flex items-start justify-between gap-2 text-xl font-semibold">
                        {trip.title}
                        <ArrowUpRight aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-terra-800" />
                      </h2>
                      <p className="text-sm leading-relaxed">{trip.description}</p>
                      <p className="mt-auto flex items-start gap-2 text-sm font-medium">
                        <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-terra-800" />
                        {trip.stops.map((stop) => stop.destination).join(" · ")}
                      </p>
                      <p className="flex items-center gap-2 text-sm">
                        <CalendarDays aria-hidden="true" className="h-4 w-4 text-terra-800" />
                        {tripDuration(startDate, endDate)}
                      </p>
                    </CardContent>
                  </Link>
                </Card>
              </CarouselItem>
            );
          })}
        </CarouselContent>
      </Carousel>
    </EntryLayout>
  );
}
