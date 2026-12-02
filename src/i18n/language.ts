export type AppLanguage = "en-US" | "pt-BR";

export const DEFAULT_LANGUAGE: AppLanguage = "en-US";

export function supportedLanguage(value: unknown): AppLanguage | undefined {
  return value === "en-US" || value === "pt-BR" ? value : undefined;
}

export function languageKey(userId?: string) {
  return `go-nomad:language:${userId ? `account:${userId}` : "guest"}`;
}

export function readLanguage(userId?: string) {
  try { return supportedLanguage(localStorage.getItem(languageKey(userId))); }
  catch { return undefined; }
}

export function saveLanguage(language: AppLanguage, userId?: string) {
  try {
    localStorage.setItem(languageKey(userId), language);
    return true;
  } catch { return false; }
}

export function hasPendingLanguage(userId: string) {
  try { return localStorage.getItem(`${languageKey(userId)}:pending`) === "true"; }
  catch { return false; }
}

export function markPendingLanguage(userId: string, pending: boolean) {
  try {
    const key = `${languageKey(userId)}:pending`;
    if (pending) localStorage.setItem(key, "true");
    else localStorage.removeItem(key);
  } catch { /* Storage is optional. */ }
}
