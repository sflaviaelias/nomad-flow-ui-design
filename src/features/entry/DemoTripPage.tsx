import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { HomeAction, homeFocus } from "@/features/home/HomeAction";
import { tripBudget, tripDate, tripDuration } from "@/lib/trip-presentation";
import EntryLayout from "./EntryLayout";
import { GuestDestinationImage, GuestPhotoCredit } from "./GuestDestinationImage";
import { guestDestinationPhotos } from "./guest-destination-photos";
import { demoTripDates, demoTrips } from "./demo-trip";

function DateRange({ startDate, endDate }: { startDate: string; endDate: string }) {
  return (
    <>
      <time dateTime={startDate}>{tripDate(startDate, "en-US")}</time>
      {" to "}
      <time dateTime={endDate}>{tripDate(endDate, "en-US")}</time>
    </>
  );
}

export default function DemoTripPage() {
  const { slug, stopSlug } = useParams();
  const { user } = useSupabaseAuth();
  const heading = useRef<HTMLHeadingElement>(null);
  const trip = demoTrips.find((example) => example.slug === slug);
  const stop = stopSlug ? trip?.stops.find((destination) => destination.slug === stopSlug) : trip?.stops[0];

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [slug, stopSlug]);

  if (!trip || !stop) {
    return (
      <EntryLayout title="Trip not found" description="Choose another itinerary to keep exploring.">
        <HomeAction to="/demo">Explore trips</HomeAction>
      </EntryLayout>
    );
  }

  const { startDate, endDate } = demoTripDates(trip);
  const totalBudget = trip.stops.reduce((total, destination) => total + destination.budget, 0);
  const photo = guestDestinationPhotos[stop.slug];

  return (
    <EntryLayout wide title={trip.title} eyebrow="Explore mode" description={`${trip.description} This itinerary is illustrative and read-only.`}>
      <Link to="/demo" className={`mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold ${homeFocus}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All itineraries
      </Link>
      <article aria-label="Trip itinerary">
        {trip.stops.length > 1 && (
          <nav aria-label="Trip stops" className="mb-5">
            <ul className="flex flex-wrap gap-2">
              {trip.stops.map((destination) => (
                <li key={destination.slug}>
                  <Link
                    to={`/demo/${trip.slug}/${destination.slug}`}
                    aria-current={destination === stop ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-xl border border-accent/30 px-3 text-sm font-medium ${homeFocus} ${destination === stop ? "bg-accent text-white" : "hover:bg-cream"}`}
                  >
                    {destination.destination}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
          <div>
            <h2 ref={heading} tabIndex={-1} className="mb-3 text-2xl font-semibold tracking-tight">
              {stop.destination}
            </h2>
            <figure>
              <div className="overflow-hidden rounded-2xl">
                <GuestDestinationImage key={photo.src} photo={photo} hero />
              </div>
              <figcaption className="mt-2"><GuestPhotoCredit photo={photo} /></figcaption>
            </figure>
          </div>
          <div className="space-y-5">
            <Card className="rounded-2xl border-accent/15 bg-cream text-accent">
              <CardContent className="space-y-3 p-5 text-sm leading-relaxed">
                <h3 className="text-lg font-semibold">During your stay</h3>
                <p><DateRange startDate={stop.startDate} endDate={stop.endDate} /></p>
                {trip.stops.length > 1 && <p>Stop budget · {tripBudget(stop.budget, trip.currency, "en-US")}</p>}
                <p>{stop.notes}</p>
              </CardContent>
            </Card>
            <div className="px-1 text-sm leading-relaxed">
              <h3 className="mb-2 text-lg font-semibold">Trip overview</h3>
              <dl className="space-y-2">
                <div>
                  <dt className="font-semibold">Duration</dt>
                  <dd>{tripDuration(startDate, endDate, "en-US")}</dd>
                  {trip.stops.length > 1 && <dd><DateRange startDate={startDate} endDate={endDate} /></dd>}
                </div>
                <div>
                  <dt className="font-semibold">Total budget</dt>
                  <dd>{tripBudget(totalBudget, trip.currency, "en-US")}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </article>
      <div className="mt-7 border-t border-accent/15 pt-6">
        <h2 className="mb-2 text-lg font-semibold">Plan your own trip</h2>
        <p className="mb-4 text-sm leading-relaxed">
          {user ? "Start with a blank itinerary." : "Sign in or create an account to plan and save your trips."}
        </p>
        {user ? (
          <HomeAction to="/trip/new">
            Create a trip <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </HomeAction>
        ) : (
          <div className="flex flex-wrap gap-3">
            <HomeAction to="/auth/signup" state={{ from: { pathname: "/trip/new" } }}>Create an account</HomeAction>
            <HomeAction secondary to="/auth/login" state={{ from: { pathname: "/trip/new" } }}>Sign in</HomeAction>
          </div>
        )}
      </div>
    </EntryLayout>
  );
}
