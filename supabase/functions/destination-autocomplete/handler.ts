import { CONTROLLED_TRIP_ORIGIN, type DestinationOption } from "../_shared/destination.ts";
import { ProviderError, type SearchLanguage } from "./core.ts";

type Options = {
  origin: string;
  allowedUsers: ReadonlySet<string>;
  authenticate: (token: string) => Promise<string | null>;
  search: (query: string, language: SearchLanguage) => Promise<DestinationOption[]>;
  now?: () => number;
};

export function createDestinationHandler({ origin, allowedUsers, authenticate, search, now = Date.now }: Options) {
  const userWindows = new Map<string, { start: number; count: number }>();
  const cache = new Map<string, { expires: number; places: DestinationOption[] }>();
  let hour = { start: now(), count: 0 };
  let cooldownUntil = 0;

  return async (request: Request) => {
    const requestedOrigin = request.headers.get("origin");
    const allowedOrigin = requestedOrigin === CONTROLLED_TRIP_ORIGIN ? CONTROLLED_TRIP_ORIGIN : origin;
    const headers = {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Vary": "Origin",
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Headers": "authorization, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Expose-Headers": "Retry-After",
    };
    const reply = (data: unknown, status = 200, retryAfter?: number) => new Response(JSON.stringify(data), {
      status, headers: { ...headers, ...(retryAfter ? { "Retry-After": String(retryAfter) } : {}) },
    });
    if (!origin || !allowedUsers.size) return reply({ error: "unavailable" }, 503);
    if (requestedOrigin !== allowedOrigin) return reply({ error: "forbidden" }, 403);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method !== "POST") return reply({ error: "method" }, 405);
    try {
      const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
      if (!token) return reply({ error: "unauthenticated" }, 401);
      const userId = await authenticate(token);
      if (!userId) return reply({ error: "unauthenticated" }, 401);
      if (!allowedUsers.has(userId)) return reply({ error: "forbidden" }, 403);

      const body = await request.json().catch(() => null);
      const query = typeof body?.query === "string" ? body.query.normalize("NFC").trim().replace(/\s+/gu, " ") : "";
      const language = body?.language;
      if ((language !== "en" && language !== "pt") || query.length > 100) return reply({ error: "invalid" }, 400);
      if (query.length < 3) return reply({ places: [] });

      const time = now();
      const window = userWindows.get(userId) ?? { start: time, count: 0 };
      const userWindow = time - window.start < 60_000 ? window : { start: time, count: 0 };
      if (userWindow.count >= 20) return reply({ error: "rateLimited" }, 429, Math.ceil((userWindow.start + 60_000 - time) / 1000));
      userWindow.count++;
      userWindows.set(userId, userWindow);
      const key = `${language}:${query.toLocaleLowerCase(language)}`;
      const cached = cache.get(key);
      if (cached && cached.expires > time) return reply({ places: cached.places });
      if (time < cooldownUntil) return reply({ error: "rateLimited" }, 429, Math.ceil((cooldownUntil - time) / 1000));

      if (time - hour.start >= 3_600_000) hour = { start: time, count: 0 };
      if (hour.count >= 100) return reply({ error: "rateLimited" }, 429, Math.ceil((hour.start + 3_600_000 - time) / 1000));
      hour.count++;
      const places = await search(query, language);
      cache.delete(key);
      if (cache.size >= 256) cache.delete(cache.keys().next().value!);
      cache.set(key, { places, expires: time + 300_000 });
      return reply({ places });
    } catch (error) {
      if (error instanceof ProviderError && error.status === 429) {
        cooldownUntil = now() + 60_000;
        return reply({ error: "rateLimited" }, 429, 60);
      }
      return reply({ error: "unavailable" }, 502);
    }
  };
}
