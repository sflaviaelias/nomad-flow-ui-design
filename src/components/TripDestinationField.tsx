import { MapPin } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { DestinationSearchError, searchDestinations } from "@/lib/destination-search";
import type { DestinationOption } from "../../supabase/functions/_shared/destination";

type Props = {
  query: string;
  selected?: DestinationOption;
  error?: string;
  onQueryChange: (value: string) => void;
  onSelect: (place: DestinationOption) => void;
};

type SearchState =
  | { kind: "idle" | "loading" }
  | { kind: "error"; status?: number }
  | { kind: "ready"; places: DestinationOption[] };

export const tripInputClass = "min-h-11 border-accent/70 bg-white text-base text-accent placeholder:text-accent/80 focus-visible:ring-accent disabled:opacity-70";

export default function TripDestinationField({ query, selected, error, onQueryChange, onSelect }: Props) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [attempt, setAttempt] = useState(0);
  const [retryUntil, setRetryUntil] = useState(0);
  const cooldown = useRef(0);
  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const language = i18n.language.startsWith("pt") ? "pt" : "en";
  const term = query.trim();
  const searchEnabled = !selected && term.length >= 3;
  const places = state.kind === "ready" ? state.places : [];
  const expanded = open && places.length > 0;
  const statusKey = state.kind === "loading" ? "searching"
    : state.kind === "error" ? state.status === 429 ? "limited" : "failed"
    : state.kind === "ready" ? places.length ? "results" : "empty" : undefined;

  useEffect(() => {
    if (!searchEnabled) return;
    if (Date.now() < cooldown.current) {
      setState({ kind: "error", status: 429 });
      return;
    }
    const controller = new AbortController();
    setState({ kind: "loading" });
    setActive(-1);
    const timer = window.setTimeout(async () => {
      try {
        const matches = await searchDestinations(query.trim(), language, controller.signal);
        if (!controller.signal.aborted) setState({ kind: "ready", places: matches });
      } catch (failure) {
        if (controller.signal.aborted) return;
        const status = failure instanceof DestinationSearchError ? failure.status : undefined;
        if (failure instanceof DestinationSearchError && status === 429) {
          cooldown.current = Date.now() + 1000 * (failure.retryAfter || 60);
          setRetryUntil(cooldown.current);
        }
        setState({ kind: "error", status });
      }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, language, searchEnabled, attempt]);

  useEffect(() => {
    if (!retryUntil) return;
    const timer = window.setTimeout(() => setRetryUntil(0), Math.max(0, retryUntil - Date.now()));
    return () => window.clearTimeout(timer);
  }, [retryUntil]);

  useEffect(() => {
    if (expanded && active >= 0) document.getElementById(`${id}-option-${active}`)?.scrollIntoView?.({ block: "nearest" });
  }, [active, expanded, id]);

  function choose(place: DestinationOption) {
    inputRef.current?.focus();
    onSelect(place);
    setState({ kind: "idle" });
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      setActive(-1);
    } else if (places.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      setOpen(true);
      const next = event.key === "ArrowDown" ? active >= places.length - 1 ? 0 : active + 1
        : active <= 0 ? places.length - 1 : active - 1;
      setActive(next);
    } else if (event.key === "Enter" && open && !selected) {
      event.preventDefault();
      if (places[active]) choose(places[active]);
    }
  }

  return (
    <div onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) {
        setOpen(false);
        setActive(-1);
      }
    }}>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">{t("trips.destination")}</label>
      <Input ref={inputRef} id={id} name="destination" className={tripInputClass}
        type="text" role="combobox" aria-required="true" aria-autocomplete="list" aria-expanded={expanded}
        aria-controls={expanded ? `${id}-results` : undefined}
        aria-activedescendant={expanded && active >= 0 ? `${id}-option-${active}` : undefined}
        aria-invalid={!!error}
        aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
        autoComplete="off" maxLength={100} value={query} placeholder={t("trips.destinationSearch.placeholder")}
        onFocus={() => { if (!selected) setOpen(true); }} onKeyDown={onKeyDown}
        onChange={(event) => {
          onQueryChange(event.target.value);
          setActive(-1);
          setState({ kind: "idle" });
          setOpen(true);
        }}
      />
      <p id={`${id}-hint`} className="mt-2 text-sm text-accent/90">{t("trips.destinationSearch.hint")}</p>
      {error && <p id={`${id}-error`} className="mt-2 text-sm font-semibold" role="alert">{error}</p>}
      <div role="status" aria-atomic="true" className={open && statusKey !== "results" ? "text-sm" : "sr-only"}>
        {open && statusKey && t(`trips.destinationSearch.${statusKey}`, { count: places.length })}
      </div>
      {open && state.kind === "error" && (
        <button type="button" className="min-h-11 text-sm font-semibold underline focus-visible:outline focus-visible:outline-2 disabled:opacity-60"
          disabled={retryUntil > 0} onClick={() => {
            setState({ kind: "loading" });
            setAttempt((value) => value + 1);
            inputRef.current?.focus();
          }}>
          {t("common.tryAgain")}
        </button>
      )}
      {expanded && (
        <ul id={`${id}-results`} role="listbox" aria-label={t("trips.destinationSearch.suggestions")}
          className="mt-2 max-h-[min(13rem,30dvh)] overflow-auto rounded-xl border border-accent/25 bg-white shadow-soft">
          {places.map((place, index) => (
            <li key={place.providerId} id={`${id}-option-${index}`} role="option" aria-selected={index === active}
              className={`flex min-h-11 cursor-pointer items-start gap-2 break-words px-3 py-2 text-sm hover:bg-terracotta-light ${index === active ? "bg-terracotta-light" : ""}`}
              onMouseDown={(event) => event.preventDefault()} onClick={() => choose(place)}>
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="font-semibold">{place.label}</span>{" · "}
                {t(`trips.destinationSearch.${place.type}`)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs">{t("trips.destinationSearch.credit")}{" "}
        <a href="https://www.geonames.org/" className="inline-flex min-h-11 items-center underline focus-visible:outline focus-visible:outline-2">GeoNames</a>
      </p>
    </div>
  );
}
