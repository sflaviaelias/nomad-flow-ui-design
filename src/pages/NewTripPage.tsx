import { useEffect, useState } from "react";
import { searchDestinations } from "@/lib/destination-search";
import { CONTROLLED_TRIP_ORIGIN } from "../../supabase/functions/_shared/destination";
import AppLanguageSelect from "@/components/AppLanguageSelect";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/PageHeader";
import TripForm from "@/components/TripForm";

const NewTripPage = () => {
  const { t } = useTranslation();
  const controlled = window.location.origin === CONTROLLED_TRIP_ORIGIN;
  const [enabled, setEnabled] = useState<boolean | null>(
    controlled ? null : import.meta.env.VITE_DESTINATION_PREVIEW_ENABLED === "true",
  );

  useEffect(() => {
    if (!controlled) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      controller.abort();
      setEnabled(false);
    }, 3500);
    // Empty searches authenticate and check the allowlist without spending GeoNames credits.
    searchDestinations("", "en", controller.signal)
      .then(() => !controller.signal.aborted && setEnabled(true))
      .catch(() => !controller.signal.aborted && setEnabled(false))
      .finally(() => window.clearTimeout(timeout));
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [controlled]);

  return (
    <div className="min-h-screen bg-background text-accent">
      <PageHeader title={t("trips.createTripTitle")} titleClassName="text-accent" rightAction={<AppLanguageSelect />}
        showBack backTo="/" backLabel={t("common.backToHome")} />
      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        <h2 className="mb-6 text-3xl font-semibold tracking-tight sm:mb-8 sm:text-4xl">{t("trips.createTripHeadline")}</h2>
        {enabled === null ? <div aria-busy="true" className="h-12 animate-pulse rounded-lg bg-muted" /> : <TripForm destinationPreview={enabled} />}
      </main>
    </div>
  );
};

export default NewTripPage;
