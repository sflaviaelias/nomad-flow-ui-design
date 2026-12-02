type GuestDestinationPhoto = Readonly<{
  src: string;
  alt: string;
  photographer: string;
  sourceUrl: string;
}>;

export type { GuestDestinationPhoto };

// Each source page identifies the city and licenses the photo under
// https://unsplash.com/license. Optimized copies are served by Go Nomad.
export const guestDestinationPhotos = {
  belgrade: {
    src: "/guest-destinations/belgrade.webp",
    alt: "Vista aérea da fortaleza de Belgrado no parque Kalemegdan",
    photographer: "Dimitrije Milenkovic",
    sourceUrl: "https://unsplash.com/photos/an-aerial-view-of-a-city-with-a-castle-XP1ozWBIPb8",
  },
  sarajevo: {
    src: "/guest-destinations/sarajevo.webp",
    alt: "Casas de Sarajevo em uma encosta arborizada",
    photographer: "Miguel Alcântara",
    sourceUrl: "https://unsplash.com/photos/aerial-view-of-city-during-daytime-0UCy5LyTn38",
  },
  tirana: {
    src: "/guest-destinations/tirana.webp",
    alt: "Praça Skanderbeg em Tirana, com montanhas ao fundo",
    photographer: "Daniel Silva",
    sourceUrl: "https://unsplash.com/photos/a-statue-of-a-man-on-a-horse-in-the-middle-of-a-street-StFWa4MBUgM",
  },
  lisbon: {
    src: "/guest-destinations/lisbon.webp",
    alt: "Telhados de Alfama vistos do miradouro das Portas do Sol em Lisboa",
    photographer: "Benjamin Pazdernik",
    sourceUrl: "https://unsplash.com/photos/a-view-of-a-city-with-many-buildings-g4EGFn02_VM",
  },
  "mexico-city": {
    src: "/guest-destinations/mexico-city.webp",
    alt: "Cúpula dourada do Palacio de Bellas Artes na Cidade do México",
    photographer: "Alexandra Tran",
    sourceUrl: "https://unsplash.com/photos/grand-ornate-building-with-golden-dome-and-city-background-G5hIgRehlYM",
  },
  oaxaca: {
    src: "/guest-destinations/oaxaca.webp",
    alt: "Fachada do Templo de Santo Domingo de Guzmán em Oaxaca",
    photographer: "Sergio Mena Ferreira",
    sourceUrl: "https://unsplash.com/photos/a-large-cathedral-with-two-towers-under-a-cloudy-sky-ElgPl_7j9IE",
  },
} satisfies Record<string, GuestDestinationPhoto>;
