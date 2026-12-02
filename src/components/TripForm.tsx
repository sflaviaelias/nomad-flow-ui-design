import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { createTrip, TripError, tripDraftSchema, updateTrip, type Trip, type TripDraft } from "@/lib/trips";
import { clearTripDraft, readTripDraft, writeTripDraft, type TripFormDraft } from "@/lib/trip-form-draft";
import { Button } from "@/components/ui/button";
export default function TripForm({ trip, onSaved, onCancel }: { trip?: Trip; onSaved?: () => void; onCancel?: () => void }) {
  const { t } = useTranslation();
  const { user } = useSupabaseAuth();
  const navigate = useNavigate();
  const cache = useQueryClient();
  // AuthProvider remonta as telas privadas quando a identidade muda.
  const [draft, setDraft] = useState(() => trip ? { destination: trip.destination, start: trip.start_date, end: trip.end_date, budget: trip.budget === null ? "" : String(trip.budget) } : readTripDraft(user?.id));
  const { destination, start, end, budget } = draft;
  const [draftSaved, setDraftSaved] = useState(true);
  const changeField = (field: keyof TripFormDraft, value: string) => setDraft((previous) => ({ ...previous, [field]: value }));
  useEffect(() => { if (!trip) setDraftSaved(writeTripDraft(user?.id, draft)); }, [user?.id, draft, trip]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const locked = useRef(false);
  const requestId = useRef<string>();
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current || !user) return;
    const budgetInput = event.currentTarget.elements.namedItem("budget") as HTMLInputElement;
    if (budgetInput.validity.badInput) { setError("trips.invalidBudget"); return; }
    if (budgetInput.validity.stepMismatch) { setError("trips.budgetPrecision"); return; }
    const parsed = tripDraftSchema.safeParse({ destination, start_date: start, end_date: end,
      budget: budget.trim() ? Number(budget) : null, currency: trip ? trip.currency : "BRL" });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const fields = {
        destination: "trips.invalidDestination",
        start_date: "trips.invalidStart",
        end_date: issue.code === "custom" && issue.params?.reason === "dateOrder" ? "trips.dateOrder" : "trips.invalidEnd",
        budget: "trips.invalidBudget",
        currency: "trips.unsupportedCurrency",
      };
      setError(fields[String(issue.path[0])] ?? "trips.saveFailed");
      return;
    }
    locked.current = true;
    setSaving(true);
    setError(null);
    const key = `go-nomad:pending-trip:${user.id}`;
    try {
      if (trip) {
        const updated = await updateTrip(user.id, trip.id, parsed.data as TripDraft);
        if (!active.current) return;
        await cache.cancelQueries({ queryKey: ["trips", user.id] });
        if (updated.destination !== trip.destination) {
          await cache.cancelQueries({ queryKey: ["trip-cover", user.id, trip.id] });
          cache.removeQueries({ queryKey: ["trip-cover", user.id, trip.id] });
        }
        if (!active.current) return;
        cache.setQueryData(["trips", user.id, trip.id], updated);
        await cache.invalidateQueries({ queryKey: ["trips", user.id] });
        if (active.current) onSaved?.();
        return;
      }
      requestId.current ??= sessionStorage.getItem(key) || crypto.randomUUID();
      sessionStorage.setItem(key, requestId.current);
      const created = await createTrip(user.id, parsed.data as TripDraft, requestId.current);
      if (!active.current) return;
      sessionStorage.removeItem(key);
      clearTripDraft(user.id);
      await cache.invalidateQueries({ queryKey: ["trips", user.id] });
      if (active.current) navigate(`/trip/${created.id}`, { replace: true });
    } catch (failure) {
      if (!active.current) return;
      setError(failure instanceof TripError ? `trips.${failure.code}` : trip ? "trips.updateFailed" : "trips.saveFailed");
    } finally { locked.current = false; if (active.current) setSaving(false); }
  }
  const currency = trip ? trip.currency : "BRL";
  return <form noValidate onSubmit={submit} className="space-y-4 p-5" aria-busy={saving}>
    <fieldset disabled={saving} className="space-y-4">
      <label className="block">{t("trips.destination")}<input className="input block w-full" required value={destination} onChange={(e) => changeField("destination", e.target.value)} /></label>
      <label className="block">{t("trips.startDate")}<input className="input block w-full" type="date" required value={start} onChange={(e) => changeField("start", e.target.value)} /></label>
      <label className="block">{t("trips.endDate")}<input className="input block w-full" type="date" required min={start || undefined} value={end} onChange={(e) => changeField("end", e.target.value)} /></label>
      <label className="block">{currency ? t("trips.optionalBudget", { currency }) : t("trips.optionalBudgetNoCurrency")}<input className="input block w-full" name="budget" type="number" min="0" step="0.01" value={budget} onChange={(e) => changeField("budget", e.target.value)} /></label>
      <Button type="submit">{saving ? t("trips.saving") : t("trips.saveTrip")}</Button>
      {trip && <Button type="button" variant="outline" onClick={onCancel}>{t("trips.cancel")}</Button>}
    </fieldset>
    {error && <p role="alert">{t(error)}</p>}
    {!draftSaved && <p role="status">{t("trips.yourBrowserCouldnTSaveThis")}</p>}
    <Link className="block underline" to="/trips">{t("common.myTrips")}</Link>
  </form>;
}
