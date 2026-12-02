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
    description: "Três cidades e um roteiro em etapas pelos Bálcãs.",
    currency: "EUR",
    stops: [
      {
        slug: "belgrade",
        destination: "Belgrade",
        startDate: "2027-05-03",
        endDate: "2027-05-08",
        budget: 480,
        notes: "Reservar as primeiras manhãs para trabalho e deixar uma tarde livre para caminhar às margens do Danúbio.",
      },
      {
        slug: "sarajevo",
        destination: "Sarajevo",
        startDate: "2027-05-09",
        endDate: "2027-05-14",
        budget: 420,
        notes: "Deixar o dia da chegada livre e dedicar uma tarde a passear pelo centro histórico.",
      },
      {
        slug: "tirana",
        destination: "Tirana",
        startDate: "2027-05-15",
        endDate: "2027-05-20",
        budget: 450,
        notes: "Encerrar a viagem com tempo para visitar um museu e rever as anotações do roteiro.",
      },
    ],
  },
  {
    slug: "one-month-in-lisbon",
    title: "One Month in Lisbon",
    description: "Um mês em uma só cidade, com tempo para criar uma rotina.",
    currency: "EUR",
    stops: [
      {
        slug: "lisbon",
        destination: "Lisbon",
        startDate: "2027-06-01",
        endDate: "2027-06-30",
        budget: 2100,
        notes: "Ficar no mesmo bairro durante todo o mês, fazer compras a pé e reservar uma tarde por semana para conhecer outro bairro.",
      },
    ],
  },
  {
    slug: "mexico-work-and-culture",
    title: "Mexico: Work and Culture",
    description: "Uma viagem que alterna trabalho remoto e tempo para explorar.",
    currency: "MXN",
    stops: [
      {
        slug: "mexico-city",
        destination: "Mexico City",
        startDate: "2027-09-06",
        endDate: "2027-09-17",
        budget: 16500,
        notes: "Concentrar reuniões durante a semana e reservar o fim de semana para museus e mercados.",
      },
      {
        slug: "oaxaca",
        destination: "Oaxaca",
        startDate: "2027-09-18",
        endDate: "2027-09-26",
        budget: 10500,
        notes: "Manter as manhãs úteis para trabalho e deixar as tardes livres para conhecer a culinária local.",
      },
    ],
  },
];

export function demoTripDates({ stops }: DemoTrip) {
  return { startDate: stops[0].startDate, endDate: stops[stops.length - 1].endDate };
}
