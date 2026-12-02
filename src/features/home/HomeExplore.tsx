import { useTranslation } from "react-i18next";
import { BriefcaseBusiness, MapPin, UsersRound, Sparkles } from "lucide-react";
export default function HomeExplore() {
  const { t } = useTranslation();
  const pillars = [
    { icon: BriefcaseBusiness, title: t("home.remoteWork"), description: t("home.planAroundWorkdaysAndTimeAway") },
    { icon: MapPin, title: t("home.localDiscovery"), description: t("home.findPlacesAndActivitiesWorthMaking") },
    { icon: UsersRound, title: t("home.community"), description: t("home.connectWithOtherTravelers") },
    { icon: Sparkles, title: t("home.aiAssistedPlanning"), description: t("home.turnEarlyIdeasIntoAnItinerary") },
  ];
  return <section id="explore" aria-labelledby="explore-heading" className="scroll-mt-6 border-t border-accent/15 pt-9 sm:pt-12">
    <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div><h2 id="explore-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("home.whatWeReExploringNext")}</h2></div>
      <p className="max-w-xs text-xs leading-relaxed text-accent/80">{t("home.theseIdeasAreStillInDevelopment")}</p>
    </div>
    <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">{pillars.map(({ icon: Icon, title, description }) => <div key={title} className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent/15 bg-cream"><Icon aria-hidden="true" className="h-4 w-4 text-[#244956]" /></span><div><h3 className="mb-1 text-sm font-semibold">{title}</h3><p className="text-xs leading-relaxed text-accent/80">{description}</p></div></div>)}</div>
  </section>;
}
