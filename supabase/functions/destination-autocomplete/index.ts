import { createClient } from "npm:@supabase/supabase-js@2.50.0";
import { searchGeoNames } from "./core.ts";
import { createDestinationHandler } from "./handler.ts";

const username = Deno.env.get("GEONAMES_USERNAME")?.trim();
const origin = Deno.env.get("DESTINATION_PREVIEW_ORIGIN")?.trim() ?? "";
const allowedUsers = new Set((Deno.env.get("DESTINATION_PREVIEW_USER_IDS") ?? "")
  .split(",").map((id) => id.trim()).filter(Boolean));
const auth = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } });

Deno.serve(createDestinationHandler({
  origin: username ? origin : "",
  allowedUsers,
  async authenticate(token) {
    const { data, error } = await auth.auth.getUser(token);
    return error || data.user?.is_anonymous ? null : data.user?.id ?? null;
  },
  search: (query, language) => searchGeoNames(query, language, username!),
}));
