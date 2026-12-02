import AppLanguageSelect from "@/components/AppLanguageSelect";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/PageHeader";
import TripForm from "@/components/TripForm";

const NewTripPage = () => {
  const { t } = useTranslation();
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
