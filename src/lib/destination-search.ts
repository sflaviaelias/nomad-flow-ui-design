import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, supabase } from "@/integrations/supabase/client";
import { isDestinationOption } from "../../supabase/functions/_shared/destination";

export class DestinationSearchError extends Error {
  constructor(readonly status: number, readonly retryAfter: number) { super("Destination lookup failed"); }
}

export async function searchDestinations(query: string, language: "en" | "pt", signal: AbortSignal) {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session) throw new DestinationSearchError(401, 0);
  const response = await fetch(`${SUPABASE_URL}/functions/v1/destination-autocomplete`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ query, language }),
    signal,
  });
  if (!response.ok) {
    const seconds = Number(response.headers.get("Retry-After"));
    throw new DestinationSearchError(response.status, Number.isFinite(seconds) ? Math.min(3600, Math.max(0, seconds)) : 0);
  }
  const { places } = await response.json();
  if (!Array.isArray(places) || places.length > 5 || !places.every(isDestinationOption)) throw new DestinationSearchError(502, 0);
  return places;
}
