import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

type Preferences = Record<string, Json | undefined>;

export async function readProfilePreferences(userId: string): Promise<Preferences> {
  const { data, error } = await supabase.from("profiles").select("preferences").eq("id", userId).maybeSingle();
  if (error || !data) throw new Error("Profile preferences unavailable");
  let value: Json = data.preferences;
  if (typeof value === "string") {
    try { value = JSON.parse(value); } catch { throw new Error("Invalid profile preferences"); }
  }
  if (value === null) return {};
  if (typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid profile preferences");
  return value;
}

const pending = new Map<string, Promise<void>>();

export function updateProfilePreferences(userId: string, patch: Preferences, isCurrent: () => boolean = () => true) {
  const request = (pending.get(userId) ?? Promise.resolve()).catch(() => {}).then(async () => {
    if (!isCurrent()) return;
    const prefs = await readProfilePreferences(userId);
    if (!isCurrent()) return;
    const { data, error } = await supabase.from("profiles").update({ preferences: { ...prefs, ...patch } })
      .eq("id", userId).select("id").maybeSingle();
    if (error || !data) throw new Error("Profile preferences update failed");
  });
  pending.set(userId, request);
  return request.finally(() => {
    if (pending.get(userId) === request) pending.delete(userId);
  });
}
