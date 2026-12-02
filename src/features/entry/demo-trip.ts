import type { guestDestinationPhotos } from "./guest-destination-photos";

type DemoStop = Readonly<{
  slug: keyof typeof guestDestinationPhotos;
  destination: string;
  startDate: string;
  endDate: string;
  budget: number;
  notes: string;
}>;

export type DemoTrip = Readonly<{
  slug: string;
  title: string;
  description: string;
  currency: string;
  stops: readonly [DemoStop, ...DemoStop[]];
}>;

// Fictional itineraries. Dates and budgets belong to consecutive, inclusive stops.
export const demoTrips: readonly DemoTrip[] = [
  {
    slug: "balkans-2027",
    title: "Balkans 2027",
    description: "An 18-day route through three Balkan capitals.",
    currency: "EUR",
    stops: [
      {
        slug: "belgrade",
        destination: "Belgrade",
        startDate: "2027-05-03",
        endDate: "2027-05-08",
        budget: 480,
        notes: "Set aside the first few mornings for work and keep an afternoon free for a walk along the Danube.",
      },
      {
        slug: "sarajevo",
        destination: "Sarajevo",
        startDate: "2027-05-09",
        endDate: "2027-05-14",
        budget: 420,
        notes: "Keep arrival day open and spend an afternoon exploring the old town.",
      },
      {
        slug: "tirana",
        destination: "Tirana",
        startDate: "2027-05-15",
        endDate: "2027-05-20",
        budget: 450,
        notes: "Leave time for a museum visit and a quiet afternoon before heading home.",
      },
    ],
  },
  {
    slug: "one-month-in-lisbon",
    title: "One Month in Lisbon",
    description: "A month in Lisbon with time to settle into a routine.",
    currency: "EUR",
    stops: [
      {
        slug: "lisbon",
        destination: "Lisbon",
        startDate: "2027-06-01",
        endDate: "2027-06-30",
        budget: 2100,
        notes: "Stay in one neighborhood, walk to the local shops, and set aside an afternoon each week to explore a different part of Lisbon.",
      },
    ],
  },
  {
    slug: "mexico-work-and-culture",
    title: "Mexico: Work and Culture",
    description: "A workation split between Mexico City and Oaxaca.",
    currency: "MXN",
    stops: [
      {
        slug: "mexico-city",
        destination: "Mexico City",
        startDate: "2027-09-06",
        endDate: "2027-09-17",
        budget: 16500,
        notes: "Schedule meetings on weekdays and keep the weekend open for museums and markets.",
      },
      {
        slug: "oaxaca",
        destination: "Oaxaca",
        startDate: "2027-09-18",
        endDate: "2027-09-26",
        budget: 10500,
        notes: "Work on weekday mornings and leave afternoons free to explore Oaxaca’s food scene.",
      },
    ],
  },
];

export function demoTripDates({ stops }: DemoTrip) {
  return { startDate: stops[0].startDate, endDate: stops[stops.length - 1].endDate };
}
