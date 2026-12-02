import { useContext } from "react";
import { useTranslation } from "react-i18next";
import { LanguageContext } from "@/i18n/language-context";
import { supportedLanguage } from "@/i18n/language";
import { homeFocus } from "@/features/home/HomeAction";

export default function AppLanguageSelect({ full = false }: { full?: boolean }) {
  const preference = useContext(LanguageContext);
  const { t } = useTranslation();
  if (!preference) return null;
  const { language, selectLanguage, status, saving } = preference;
  return <div className={full ? "w-full" : "relative shrink-0"}>
    <label className={full ? "flex flex-col gap-2 text-sm font-medium" : "block"}>
      <span className={full ? undefined : "sr-only"}>{t("language_app")}</span>
      <select
        className={`min-h-11 rounded-lg border border-accent/25 bg-background px-2 text-sm text-accent ${homeFocus}`}
        value={language}
        onChange={(event) => {
          const next = supportedLanguage(event.target.value);
          if (next) void selectLanguage(next);
        }}
        disabled={saving}
      >
        <option value="en-US" lang="en">{full ? "English" : "EN"}</option>
        <option value="pt-BR" lang="pt-BR">{full ? "Português (Brasil)" : "PT-BR"}</option>
      </select>
    </label>
    {status && <div className={full ? "mt-2 text-sm" : "absolute right-0 top-full z-20 mt-1 w-56 rounded-lg border border-accent/20 bg-white p-2 text-xs shadow"}>
      <p role="status">{t(`language.${status}`)}</p>
      {status === "syncFailed" && <button type="button" className="mt-1 underline" onClick={() => void selectLanguage(language)}>{t("common.tryAgain")}</button>}
    </div>}
  </div>;
}
