import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { guestDestinationPhotos as photos, type GuestDestinationPhoto } from "@/features/entry/guest-destination-photos";
import { GuestPhotoCredit } from "@/features/entry/GuestDestinationImage";
import type { DestinationOption } from "../../supabase/functions/_shared/destination";

const local: Partial<Record<string, GuestDestinationPhoto>> = {
  "2267057": photos.lisbon,
  "792680": photos.belgrade,
  "3191281": photos.sarajevo,
  "3183875": photos.tirana,
  "3530597": photos["mexico-city"],
  "3522507": photos.oaxaca,
};

async function lookupPhoto(place: DestinationOption, signal: AbortSignal) {
  const country = new Intl.DisplayNames("en", { type: "region" }).of(place.countryCode);
  const titles = place.type === "country" ? country : [place.name, place.name + ", " + country].join("|");
  if (!titles || (place.type === "city" && !place.coordinates)) return null;
  const params = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", origin: "*", redirects: "1", titles,
    prop: "pageimages|coordinates", piprop: "thumbnail|name", pithumbsize: "800", pilicense: "free",
  });
  const response = await fetch("https://en.wikipedia.org/w/api.php?" + params, {
    signal, referrerPolicy: "no-referrer", credentials: "omit",
  });
  if (!response.ok) return null;
  const data = await response.json();
  for (const page of data.query?.pages ?? []) {
    const src = page.thumbnail?.source;
    if (!src?.startsWith("https://upload.wikimedia.org/") || !page.pageimage ||
        /flag of|\.svg$|locator map/i.test(page.pageimage)) continue;
    // Reject namesakes when the article points to a different city.
    if (place.type === "city") {
      const point = page.coordinates?.[0];
      const coords = place.coordinates;
      if (!point || !coords || !(Math.hypot(point.lat - coords.lat, point.lon - coords.lng) < 0.3)) continue;
    }
    return { src: String(src), sourceUrl: "https://en.wikipedia.org/wiki/File:" + encodeURIComponent(page.pageimage) };
  }
  return null;
}

export default function SelectedDestinationPhoto({ place }: { place: DestinationOption }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const bundled = local[place.providerId];
  const remote = useQuery({
    queryKey: ["destination-photo", place.providerId],
    queryFn: ({ signal }) => lookupPhoto(place, signal),
    enabled: !bundled, staleTime: 3600000, retry: false, refetchOnWindowFocus: false,
  });
  const photo = bundled ?? remote.data;
  const unavailable = failed || (!photo && !remote.isPending);
  return <figure>
    <div className="relative grid h-40 place-items-center bg-gradient-to-br from-cream to-terracotta-light lg:h-56">
      {!loaded && <span role="status" className="text-sm text-accent">
        {t(unavailable ? "cover.unavailable" : "cover.loading")}
      </span>}
      {photo && !failed && <img src={photo.src} alt={t("cover.alt", { destination: place.label })}
        referrerPolicy="no-referrer" onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
        className={`absolute inset-0 h-full w-full object-cover motion-safe:transition-opacity ${loaded ? "opacity-100" : "opacity-0"}`} />}
    </div>
    {loaded && photo && <figcaption className="px-4 pt-2 text-xs text-accent">
      {bundled ? <GuestPhotoCredit photo={bundled} /> :
        <a className="underline" target="_blank" rel="noopener noreferrer" href={photo.sourceUrl}>Wikimedia Commons ↗</a>}
    </figcaption>}
  </figure>;
}
