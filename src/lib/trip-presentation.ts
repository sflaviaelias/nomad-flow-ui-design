import { localDateKey } from "./trips";
export function tripStatus(start: string, end: string, today = localDateKey()) {
  if (today < start) return { label: "Planejada", className: "bg-terracotta-light text-accent" };
  if (today > end) return { label: "Concluída", className: "bg-background-dark text-accent" };
  return { label: "Em viagem", className: "bg-accent text-white" };
}
export function tripDuration(start: string, end: string, locale: "pt-BR" | "en-US" = "pt-BR") {
  const days = Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1;
  if (locale === "en-US") {
    return Number.isFinite(days) && days > 0 ? `${days} ${days === 1 ? "day" : "days"}` : "Duration unavailable";
  }
  return Number.isFinite(days) && days > 0 ? `${days} ${days === 1 ? "dia" : "dias"}` : "Duração não informada";
}
export function tripDate(date: string, locale: "pt-BR" | "en-US" = "pt-BR") {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? (locale === "en-US" ? "Date unavailable" : "Data não informada") : new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(parsed);
}
export function tripBudget(value: number | null, currency: string | null, locale: "pt-BR" | "en-US" = "pt-BR") {
  const unavailable = locale === "en-US" ? "Budget unavailable" : "Não informado";
  if (value === null || !Number.isFinite(value)) return unavailable;
  try { return new Intl.NumberFormat(locale, { style: "currency", currency: currency || "BRL", currencyDisplay: locale === "en-US" ? "code" : "symbol" }).format(value); }
  catch { return unavailable; }
}
