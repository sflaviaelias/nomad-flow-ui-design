import { describe, expect, it, vi } from "vitest";
import { normalizePlaces, searchGeoNames, ProviderError } from "./core";
import { createDestinationHandler } from "./handler";

const paris = { geonameId: 2988507, name: "Paris", fcode: "PPLC", countryCode: "FR", adminName1: "Île-de-France", lat: "48.85", lng: "2.35" };
const texas = { geonameId: 4717560, name: "Paris", fcode: "PPL", countryCode: "US", adminName1: "Texas" };
const kazakhstan = { geonameId: 1522867, name: "Kazakhstan", fcode: "PCLI", countryCode: "KZ" };
const almaty = { geonameId: 1526384, name: "Almaty", fcode: "PPLA", countryCode: "KZ", adminName1: "Almaty" };
const lisbon = { geonameId: 2267057, name: "Lisboa", toponymName: "Lisbon", fcode: "PPLC", countryCode: "PT" };

describe("GeoNames adapter", () => {
  it("disambiguates cities, distinguishes countries and localizes labels without changing IDs", () => {
    const rows = [paris, texas, kazakhstan, almaty, lisbon, paris, { ...paris, fcode: "ADM1" }];
    expect(normalizePlaces(rows, "pt").map(({ label, type, providerId }) => [label, type, providerId])).toEqual([
      ["Paris, Île-de-France, França", "city", "2988507"],
      ["Paris, Texas, Estados Unidos", "city", "4717560"],
      ["Cazaquistão", "country", "1522867"],
      ["Almaty, Cazaquistão", "city", "1526384"],
      ["Lisboa, Portugal", "city", "2267057"],
    ]);
    expect(normalizePlaces([kazakhstan], "en")[0].label).toBe("Kazakhstan");
  });

  it("encodes accents and restricts provider feature types", async () => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ geonames: [] }));
    await expect(searchGeoNames("São Paulo", "pt", "test-account", http)).resolves.toEqual([]);
    const url = new URL(String(http.mock.calls[0][0]));
    expect(url.origin + url.pathname).toBe("https://secure.geonames.org/searchJSON");
    expect(http.mock.calls[0][1]).toMatchObject({ redirect: "error", signal: expect.any(AbortSignal) });
    expect(url.searchParams.get("name_startsWith")).toBe("São Paulo");
    expect(url.searchParams.get("lang")).toBe("pt");
    expect(url.searchParams.getAll("featureCode")).toEqual(expect.arrayContaining(["PCLI", "PPLC", "PPL"]));
  });

  it.each([
    [200, { status: { value: 19 } }, 429],
    [429, {}, 429],
    [503, {}, 502],
    [200, { unexpected: true }, 502],
  ])("maps upstream HTTP %i payload %j to %i", async (status, data, mapped) => {
    const http = vi.fn<typeof fetch>().mockResolvedValue(Response.json(data, { status }));
    await expect(searchGeoNames("Paris", "en", "test-account", http)).rejects.toMatchObject({ status: mapped });
  });
});

const origin = "https://preview.example";
const makeRequest = (query: string, token = "allowed", requestedOrigin = origin) => new Request("https://edge.example", {
  method: "POST",
  headers: { origin: requestedOrigin, Authorization: `Bearer ${token}`, "content-type": "application/json" },
  body: JSON.stringify({ query, language: "en" }),
});
const authenticate = async (token: string) => token === "invalid" ? null : token;

it("checks origin and authenticated allowlist before querying and skips short search text", async () => {
  const search = vi.fn().mockResolvedValue([]);
  const handler = createDestinationHandler({ origin, allowedUsers: new Set(["allowed"]), authenticate, search });
  expect((await handler(makeRequest("Paris", "allowed", "https://other.example"))).status).toBe(403);
  expect((await handler(makeRequest("Paris", "invalid"))).status).toBe(401);
  expect((await handler(makeRequest("Paris", "other"))).status).toBe(403);
  expect(await (await handler(makeRequest(" "))).json()).toEqual({ places: [] });
  expect(search).not.toHaveBeenCalled();
});

it("caches normalized requests and limits repeated searches", async () => {
  const search = vi.fn().mockResolvedValue([]);
  const handler = createDestinationHandler({ origin, allowedUsers: new Set(["allowed"]), authenticate, search });
  for (let i = 0; i < 20; i++) expect((await handler(makeRequest(i % 2 ? " Paris " : "paris"))).status).toBe(200);
  expect(search).toHaveBeenCalledTimes(1);
  const throttled = await handler(makeRequest("Almaty"));
  expect(throttled.status).toBe(429);
  expect(Number(throttled.headers.get("Retry-After"))).toBeGreaterThan(0);
});

it("backs off on provider throttling without doing another upstream request", async () => {
  const search = vi.fn().mockRejectedValue(new ProviderError(429));
  const handler = createDestinationHandler({ origin, allowedUsers: new Set(["allowed"]), authenticate, search });
  expect((await handler(makeRequest("Paris"))).status).toBe(429);
  expect((await handler(makeRequest("Lisbon"))).status).toBe(429);
  expect(search).toHaveBeenCalledTimes(1);
});

it("returns an explicit unavailable response on transport failure and retries the next request", async () => {
  const http = vi.fn<typeof fetch>()
    .mockRejectedValueOnce(new TypeError("TLS failure for username=test-account"))
    .mockResolvedValueOnce(Response.json({ geonames: [lisbon] }));
  const handler = createDestinationHandler({
    origin, allowedUsers: new Set(["allowed"]), authenticate,
    search: (query, language) => searchGeoNames(query, language, "test-account", http),
  });
  const failed = await handler(makeRequest("Lis"));
  expect(failed.status).toBe(502);
  expect(await failed.json()).toEqual({ error: "unavailable" });
  const recovered = await handler(makeRequest("Lis"));
  expect(recovered.status).toBe(200);
  expect(await recovered.text()).toContain("2267057");
});

it("accepts preflight only for the exact configured preview origin", async () => {
  const handler = createDestinationHandler({
    origin, allowedUsers: new Set(["allowed"]), authenticate, search: vi.fn(),
  });
  const preflight = (value: string) => handler(new Request("https://edge.example", {
    method: "OPTIONS", headers: { origin: value },
  }));
  const response = await preflight(origin);
  expect(response.status).toBe(204);
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe(origin);
  expect((await preflight(origin + "/")).status).toBe(403);
});

it("checks access on the controlled domain without calling GeoNames for an empty query", async () => {
  const domain = "https://nomad-flow-ui-design.vercel.app";
  const search = vi.fn();
  const handler = createDestinationHandler({ origin, allowedUsers: new Set(["allowed"]), authenticate, search });
  const response = await handler(makeRequest("", "allowed", domain));
  expect(response.status).toBe(200);
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe(domain);
  expect((await handler(makeRequest("Lis", "other", domain))).status).toBe(403);
  expect((await handler(makeRequest("Lis", "allowed", domain + ".example"))).status).toBe(403);
  expect(search).not.toHaveBeenCalled();
});
