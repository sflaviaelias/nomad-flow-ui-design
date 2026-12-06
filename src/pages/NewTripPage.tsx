import AppLanguageSelect from "@/components/AppLanguageSelect";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/PageHeader";
import TripForm from "@/components/TripForm";

const NewTripPage = () => {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-background text-accent">
      <PageHeader title={t("trips.createTripTitle")} titleClassName="text-accent" rightAction={<AppLanguageSelect />}
        showBack backTo="/" backLabel={t("common.backToHome")} />
      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        <h2 className="mb-6 text-3xl font-semibold tracking-tight sm:mb-8 sm:text-4xl">{t("trips.createTripHeadline")}</h2>
        <TripForm destinationPreview={import.meta.env.VITE_DESTINATION_PREVIEW_ENABLED === "true"} />
      </main>
    </div>
  );
};

export default NewTripPage;
