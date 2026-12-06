import i18n from "@/i18n/config";
import type { AppLanguage } from "@/i18n/language";
import { localDateKey, type Trip } from "./trips";
function tripPhase(start: string, end: string, today: string) {
  if (today < start) return "upcoming";
  if (today > end) return "past";
  return "inProgress";
}

export function groupTrips<T extends Pick<Trip, "id" | "start_date" | "end_date">>(
  trips: readonly T[],
  today = localDateKey(),
) {
  const groups = { inProgress: [] as T[], upcoming: [] as T[], past: [] as T[] };
  for (const trip of trips) {
    groups[tripPhase(trip.start_date, trip.end_date, today)].push(trip);
  }

  // Match Home's preference for the most recently started active trip.
  groups.inProgress.sort((a, b) => b.start_date.localeCompare(a.start_date) || a.id.localeCompare(b.id));
  groups.upcoming.sort((a, b) => a.start_date.localeCompare(b.start_date) || a.id.localeCompare(b.id));
  groups.past.sort((a, b) => b.end_date.localeCompare(a.end_date) || b.start_date.localeCompare(a.start_date) || a.id.localeCompare(b.id));
  return groups;
}

export function tripStatus(start: string, end: string, today = localDateKey(), locale: AppLanguage = "pt-BR") {
  const t = i18n.getFixedT(locale);
  const phase = tripPhase(start, end, today);
  if (phase === "upcoming") return { label: t("tripFormat.planned"), className: "bg-terracotta-light text-accent" };
  if (phase === "past") return { label: t("tripFormat.completed"), className: "bg-background-dark text-accent" };
  return { label: t("tripFormat.inProgress"), className: "bg-accent text-white" };
}
export function tripDuration(start: string, end: string, locale: AppLanguage = "pt-BR") {
  const days = Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1;
  const t = i18n.getFixedT(locale);
  return Number.isFinite(days) && days > 0 ? t("tripFormat.days", { count: days }) : t("tripFormat.durationUnavailable");
}
export function tripDate(date: string, locale: AppLanguage = "pt-BR") {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? i18n.getFixedT(locale)("tripFormat.dateUnavailable") : new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(parsed);
}
export function tripBudget(value: number | null, currency: string | null, locale: AppLanguage = "pt-BR") {
  const unavailable = i18n.getFixedT(locale)("tripFormat.budgetUnavailable");
  if (value === null || !Number.isFinite(value)) return unavailable;
  try { return new Intl.NumberFormat(locale, { style: "currency", currency: currency || "BRL", currencyDisplay: locale === "en-US" ? "code" : "symbol" }).format(value); }
  catch { return unavailable; }
}
