import i18n from "@/i18n/config";
import type { AppLanguage } from "@/i18n/language";
import { localDateKey } from "./trips";
export function tripStatus(start: string, end: string, today = localDateKey(), locale: AppLanguage = "pt-BR") {
  const t = i18n.getFixedT(locale);
  if (today < start) return { label: t("tripFormat.planned"), className: "bg-terracotta-light text-accent" };
  if (today > end) return { label: t("tripFormat.completed"), className: "bg-background-dark text-accent" };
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
