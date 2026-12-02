import type { guestDestinationPhotos } from "./guest-destination-photos";

type DemoStop = Readonly<{
  slug: keyof typeof guestDestinationPhotos;
  startDate: string;
  endDate: string;
  budget: number;
}>;

export type DemoTrip = Readonly<{
  slug: string;
  currency: string;
  stops: readonly [DemoStop, ...DemoStop[]];
}>;

// Fictional itineraries. Dates and budgets belong to consecutive, inclusive stops.
export const demoTrips: readonly DemoTrip[] = [
  {
    slug: "balkans-2027",
    currency: "EUR",
    stops: [
      {
        slug: "belgrade",
        startDate: "2027-05-03",
        endDate: "2027-05-08",
        budget: 480,
      },
      {
        slug: "sarajevo",
        startDate: "2027-05-09",
        endDate: "2027-05-14",
        budget: 420,
      },
      {
        slug: "tirana",
        startDate: "2027-05-15",
        endDate: "2027-05-20",
        budget: 450,
      },
    ],
  },
  {
    slug: "one-month-in-lisbon",
    currency: "EUR",
    stops: [
      {
        slug: "lisbon",
        startDate: "2027-06-01",
        endDate: "2027-06-30",
        budget: 2100,
      },
    ],
  },
  {
    slug: "mexico-work-and-culture",
    currency: "MXN",
    stops: [
      {
        slug: "mexico-city",
        startDate: "2027-09-06",
        endDate: "2027-09-17",
        budget: 16500,
      },
      {
        slug: "oaxaca",
        startDate: "2027-09-18",
        endDate: "2027-09-26",
        budget: 10500,
      },
    ],
  },
];

export function demoTripDates({ stops }: DemoTrip) {
  return { startDate: stops[0].startDate, endDate: stops[stops.length - 1].endDate };
}
