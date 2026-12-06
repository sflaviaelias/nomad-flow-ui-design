import AppLanguageSelect from "@/components/AppLanguageSelect";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/PageHeader";
import TripForm from "@/components/TripForm";

const NewTripPage = () => {
  const { t } = useTranslation();
  if (import.meta.env.VITE_DESTINATION_PREVIEW_ENABLED === "true") {
    return (
      <div className="min-h-screen bg-background text-accent">
        <PageHeader title={t("trips.createTripTitle")} titleClassName="text-accent" rightAction={<AppLanguageSelect />}
          showBack backTo="/" backLabel={t("common.backToHome")} />
        <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
          <h2 className="mb-6 text-3xl font-semibold tracking-tight sm:mb-8 sm:text-4xl">{t("trips.createTripHeadline")}</h2>
          <TripForm destinationPreview />
        </main>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-[#FAF3EC] flex flex-col">
      <PageHeader title={t("trips.planANewTrip")} rightAction={<AppLanguageSelect />} showBack backTo="/" backLabel={t("common.backToHome")} />
      <main className="flex-1 w-full max-w-xl mx-auto pt-2 pb-6 px-2 md:px-0">
        <TripForm />
      </main>
    </div>
  );
};

export default NewTripPage;
