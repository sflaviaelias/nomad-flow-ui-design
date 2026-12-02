import { createContext } from "react";
import type { AppLanguage } from "./language";

export const LanguageContext = createContext<{
  language: AppLanguage;
  selectLanguage: (language: AppLanguage) => Promise<void>;
  status: "syncFailed" | "storageFailed" | null;
  saving: boolean;
} | null>(null);
