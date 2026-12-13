export const CONTROLLED_TRIP_ORIGIN = "https://nomad-flow-ui-design.vercel.app";

export type DestinationOption = {
  provider: "geonames";
  providerId: string;
  type: "city" | "country";
  name: string;
  label: string;
  countryName: string;
  countryCode: string;
  adminRegion?: string;
  coordinates?: { lat: number; lng: number };
};

export function isDestinationOption(value: unknown): value is DestinationOption {
  if (!value || typeof value !== "object") return false;
  const place = value as Partial<DestinationOption>;
  const text = (input: unknown) => typeof input === "string" && input.trim().length > 0 && input.length <= 320;
  const coordinates = place.coordinates;
  return place.provider === "geonames"
    && typeof place.providerId === "string" && /^[1-9]\d{0,14}$/.test(place.providerId)
    && (place.type === "city" || place.type === "country")
    && text(place.name) && text(place.label) && text(place.countryName)
    && typeof place.countryCode === "string" && /^[A-Z]{2}$/.test(place.countryCode)
    && (place.adminRegion === undefined || text(place.adminRegion))
    && (coordinates === undefined || (!!coordinates && Math.abs(coordinates.lat) <= 90
      && Math.abs(coordinates.lng) <= 180 && Number.isFinite(coordinates.lat) && Number.isFinite(coordinates.lng)));
}
