import { useTranslation } from "react-i18next";

import React from "react";
import countriesList from "./countriesList";

const englishCountryNames = new Intl.DisplayNames("en", { type: "region" });

// value: código do país, ex: "BR"
export default function CountrySelect({
  value,
  onChange,
  disabled,
  language = "pt-BR",
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  language?: "en" | "pt-BR";
}) {
  const { t } = useTranslation();
  return (
    <select
      className="block w-full py-2 px-3 rounded-md border border-gray-200 bg-[#FAF3EC] text-base"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required
      disabled={disabled}
    >
      <option value="">{language === "en" ? t("auth.selectCountry") : "Selecione seu país"}</option>
      {countriesList.map((country) => (
        <option key={country.code} value={country.code}>
          {country.flag} {language === "en" ? englishCountryNames.of(country.code) ?? country.name : country.name}
        </option>
      ))}
    </select>
  );
}
