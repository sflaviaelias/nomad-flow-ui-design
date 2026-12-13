import SelectedDestinationPhoto from "./SelectedDestinationPhoto";
import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { createTrip, TripError, tripDraftSchema, updateTrip, type Trip, type TripDraft } from "@/lib/trips";
import { clearTripDraft, readTripDraft, writeTripDraft, type TripFormDraft } from "@/lib/trip-form-draft";
import { Button } from "@/components/ui/button";
import TripDestinationField, { tripInputClass } from "@/components/TripDestinationField";
import { Input } from "@/components/ui/input";
import { Compass, MapPin } from "lucide-react";
import type { DestinationOption } from "../../supabase/functions/_shared/destination";

type Field = "destination" | "start" | "end" | "budget";

function DestinationSummary({ selected, manualDestination }: { selected?: DestinationOption; manualDestination?: string }) {
  const { t, i18n } = useTranslation();
  const country = selected && new Intl.DisplayNames(i18n.language, { type: "region" }).of(selected.countryCode);
  const manual = manualDestination !== undefined;
  const title = t(manual ? "trips.destinationSummary" : "trips.destinationSearch.summary");
  const label = selected?.label ?? manualDestination?.trim();
  return (
    <aside aria-label={title} className="overflow-hidden rounded-2xl border border-accent/20 bg-white shadow-soft lg:col-start-2 lg:row-start-1 lg:row-span-2">
      {selected ? <SelectedDestinationPhoto key={selected.providerId} place={selected} /> : <div className="flex items-center justify-center bg-gradient-to-br from-cream to-terracotta-light px-4 py-4 lg:min-h-32">
        <Compass className="h-8 w-8 text-accent lg:h-12 lg:w-12" aria-hidden="true" />
      </div>}
      <div className="min-w-0 p-4 sm:p-5">
        <h2 className="text-base font-semibold">{title}</h2>
        {label ? (
          <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">
              <strong>{label}</strong>
              {selected && <><br />{t(`trips.destinationSearch.${selected.type}`)}{selected.type === "city" && country ? ` · ${country}` : ""}</>}
            </span>
          </p>
        ) : <p className="mt-2 text-sm">{t(manual ? "trips.destinationSummaryEmpty" : "trips.destinationSearch.noSelection")}</p>}
      </div>
    </aside>
  );
}
export default function TripForm({ trip, onSaved, onCancel, destinationPreview = false }: { trip?: Trip; onSaved?: () => void; onCancel?: () => void; destinationPreview?: boolean }) {
  const { t } = useTranslation();
  const { user } = useSupabaseAuth();
  const navigate = useNavigate();
  const cache = useQueryClient();
  // AuthProvider remonta as telas privadas quando a identidade muda.
  const [draft, setDraft] = useState(() => trip ? { destination: trip.destination, start: trip.start_date, end: trip.end_date, budget: trip.budget === null ? "" : String(trip.budget) } : readTripDraft(user?.id));
  const { destination, start, end, budget, selectedDestination } = draft;
  const preview = destinationPreview && !trip;
  const [draftSaved, setDraftSaved] = useState(true);
  const [invalidField, setInvalidField] = useState<Field | null>(null);
  const changeField = (field: Field, value: string) => {
    setDraft((previous) => ({
      ...previous, [field]: value,
      ...(field === "destination" ? { selectedDestination: undefined } : {}),
    }));
    if (invalidField === field) { setInvalidField(null); setError(null); }
  };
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
    const form = event.currentTarget;
    function invalid(field: Field, message: string) {
      setError(message);
      if (!trip) {
        setInvalidField(field);
        (form.elements.namedItem(field) as HTMLElement | null)?.focus();
      }
    }
    const budgetInput = form.elements.namedItem("budget") as HTMLInputElement;
    if (preview && !selectedDestination) { invalid("destination", "trips.destinationSearch.selectionRequired"); return; }
    if (budgetInput.validity.badInput) { invalid("budget", "trips.invalidBudget"); return; }
    if (budgetInput.validity.stepMismatch) { invalid("budget", "trips.budgetPrecision"); return; }
    const parsed = tripDraftSchema.safeParse({ destination: preview ? selectedDestination!.label : destination, start_date: start, end_date: end,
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
      const key = String(issue.path[0]) as keyof typeof fields;
      const field = { destination: "destination", start_date: "start", end_date: "end", budget: "budget", currency: "budget" } as const;
      invalid(field[key] ?? "destination", fields[key] ?? "trips.saveFailed");
      return;
    }
    locked.current = true;
    setSaving(true);
    setError(null);
    setInvalidField(null);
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
  if (!trip) {
    const fieldError = (field: Field) => invalidField === field && error ? t(error) : undefined;
    const inputErrorProps = (field: Field) => ({
      "aria-invalid": !!fieldError(field),
      "aria-describedby": fieldError(field) ? `trip-create-${field}-error` : undefined,
    });
    function fieldMessage(field: Field) {
      const message = fieldError(field);
      return message && <p id={`trip-create-${field}-error`} className="mt-2 text-sm font-semibold" role="alert">{message}</p>;
    }

    return (
      <form noValidate onSubmit={submit} aria-busy={saving}>
        <fieldset disabled={saving} className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-10">
          <div className="min-w-0 rounded-2xl border border-accent/20 bg-white p-4 shadow-soft sm:p-6 lg:col-start-1 lg:row-start-1">
            {preview ? (
              <TripDestinationField query={destination} selected={selectedDestination} error={fieldError("destination")}
                onQueryChange={(value) => changeField("destination", value)}
                onSelect={(place) => {
                  setDraft((previous) => ({ ...previous, destination: place.label, selectedDestination: place }));
                  if (invalidField === "destination") { setInvalidField(null); setError(null); }
                }}
              />
            ) : (
              <>
                <label htmlFor="trip-create-destination" className="mb-2 block text-sm font-semibold">{t("trips.destination")}</label>
                <Input id="trip-create-destination" name="destination" className={tripInputClass} type="text"
                  required value={destination} placeholder={t("trips.destinationManualPlaceholder")}
                  {...inputErrorProps("destination")} onChange={(event) => changeField("destination", event.target.value)} />
                {fieldMessage("destination")}
              </>
            )}
          </div>
          {preview ? <DestinationSummary selected={selectedDestination} /> : <DestinationSummary manualDestination={destination} />}
          <div className="min-w-0 space-y-6 rounded-2xl border border-accent/20 bg-white p-4 shadow-soft sm:p-6 lg:col-start-1 lg:row-start-2">
            <fieldset>
              <legend className="mb-3 text-lg font-semibold">{t("trips.travelDates")}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="min-w-0 space-y-2 text-sm font-medium">
                  <span>{t("trips.startDate")}</span>
                  <Input name="start" type="date" className={tripInputClass} required value={start}
                    {...inputErrorProps("start")} onChange={(event) => changeField("start", event.target.value)} />
                  {fieldMessage("start")}
                </label>
                <label className="min-w-0 space-y-2 text-sm font-medium">
                  <span>{t("trips.endDate")}</span>
                  <Input name="end" type="date" className={tripInputClass} required min={start || undefined} value={end}
                    {...inputErrorProps("end")} onChange={(event) => changeField("end", event.target.value)} />
                  {fieldMessage("end")}
                </label>
              </div>
            </fieldset>
            <label className="block space-y-2 text-sm font-medium">
              <span>{t("trips.optionalBudget", { currency: "BRL" })}</span>
              <Input name="budget" type="number" min="0" step="0.01" inputMode="decimal" value={budget} className={tripInputClass}
                {...inputErrorProps("budget")} onChange={(event) => changeField("budget", event.target.value)} />
              {fieldMessage("budget")}
            </label>
            {error && !invalidField && <p role="alert" className="rounded-lg bg-terracotta-light p-3 text-sm">{t(error)}</p>}
            {!draftSaved && <p role="status" className="text-sm">{t("trips.yourBrowserCouldnTSaveThis")}</p>}
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-4">
              <Button type="submit" className="min-h-12 w-full rounded-xl bg-terracotta-dark px-5 font-semibold text-white hover:bg-accent focus-visible:ring-accent sm:w-auto">
                {saving ? t("trips.saving") : t("trips.createTripAction")}
              </Button>
              <Link to="/trips" className="inline-flex min-h-11 items-center rounded px-2 text-sm font-semibold underline focus-visible:outline focus-visible:outline-2">
                {t("trips.backToMyTrips")}
              </Link>
              <span role="status" className="sr-only">{saving ? t("trips.saving") : ""}</span>
            </div>
          </div>
        </fieldset>
      </form>
    );
  }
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
