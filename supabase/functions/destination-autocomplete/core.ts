import { isDestinationOption, type DestinationOption } from "../_shared/destination.ts";

export type SearchLanguage = "en" | "pt";
const countryCodes = ["PCLI", "PCLD", "PCLF", "PCLS"];
const cityCodes = ["PPLC", "PPLA", "PPLA2", "PPLA3", "PPLA4", "PPL"];
const regions = {
  en: new Intl.DisplayNames("en", { type: "region", fallback: "none" }),
  pt: new Intl.DisplayNames("pt-BR", { type: "region", fallback: "none" }),
};

function coordinate(value: unknown) {
  return typeof value === "number" || (typeof value === "string" && value.trim()) ? Number(value) : NaN;
}

export function normalizePlaces(rows: unknown[], language: SearchLanguage) {
  const places = new Map<string, DestinationOption>();
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const item = row as Record<string, unknown>;
    const code = item.fcode;
    const country = typeof code === "string" && countryCodes.includes(code);
    if (!country && !(typeof code === "string" && cityCodes.includes(code))) continue;
    if (typeof item.countryCode !== "string" || !/^[A-Z]{2}$/.test(item.countryCode)) continue;
    const countryName = regions[language].of(item.countryCode) ?? item.countryName;
    if (typeof countryName !== "string" || typeof item.name !== "string") continue;
    const canonicalName = typeof item.toponymName === "string" ? item.toponymName : item.name;
    const adminRegion = typeof item.adminName1 === "string" ? item.adminName1.trim() : "";
    const cityLabel = [item.name, adminRegion, countryName].filter((part, index, all) =>
      part && all.findIndex((other) => other.toLocaleLowerCase() === part.toLocaleLowerCase()) === index).join(", ");
    const lat = coordinate(item.lat);
    const lng = coordinate(item.lng);
    const place = {
      provider: "geonames",
      providerId: String(item.geonameId),
      type: country ? "country" : "city",
      name: canonicalName,
      label: country ? countryName : cityLabel,
      countryName,
      countryCode: item.countryCode,
      ...(adminRegion && !country ? { adminRegion } : {}),
      ...(Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { coordinates: { lat, lng } } : {}),
    };
    if (isDestinationOption(place) && !places.has(place.providerId)) places.set(place.providerId, place);
  }
  return [...places.values()].slice(0, 5);
}

export class ProviderError extends Error {
  constructor(readonly status: 429 | 502) { super("Destination provider unavailable"); }
}

export async function searchGeoNames(query: string, language: SearchLanguage, username: string, http: typeof fetch = fetch) {
  const url = new URL("https://secure.geonames.org/searchJSON");
  url.search = new URLSearchParams({
    name_startsWith: query, orderby: "relevance", lang: language, maxRows: "15", username,
  }).toString();
  for (const code of [...countryCodes, ...cityCodes]) url.searchParams.append("featureCode", code);
  let response: Response;
  try {
    response = await http(url, { signal: AbortSignal.timeout(4500), redirect: "error" });
  } catch {
    // Transport errors may include the full URL with the provider username.
    throw new ProviderError(502);
  }
  if (!response.ok) throw new ProviderError(response.status === 429 ? 429 : 502);
  const data = await response.json();
  if (data?.status) throw new ProviderError([18, 19, 20].includes(Number(data.status.value)) ? 429 : 502);
  if (!Array.isArray(data?.geonames)) throw new ProviderError(502);
  return normalizePlaces(data.geonames, language);
}
