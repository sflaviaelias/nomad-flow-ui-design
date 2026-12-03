import { ArrowDown, ArrowUpRight, BriefcaseBusiness, CalendarDays, Compass, MapPin, Sparkles, UsersRound, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import HomeHeader from "@/components/HomeHeader";
import ExploreTripCard from "@/features/entry/ExploreTripCard";
import { GuestDestinationImage, GuestPhotoCredit } from "@/features/entry/GuestDestinationImage";
import { demoTrips } from "@/features/entry/demo-trip";
import { guestDestinationPhotos } from "@/features/entry/guest-destination-photos";
import { HomeAction, homeFocus } from "./HomeAction";

const availableFeatures = [
  { icon: MapPin, key: "destination" },
  { icon: CalendarDays, key: "dates" },
  { icon: Wallet, key: "budget" },
] as const;

const futureFeatures = [
  { icon: BriefcaseBusiness, key: "remoteWork" },
  { icon: MapPin, key: "localDiscovery" },
  { icon: UsersRound, key: "community" },
  { icon: Sparkles, key: "aiAssistedPlanning" },
] as const;

const pageWidth = "mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10";
const sectionTitle = "text-3xl font-semibold leading-tight tracking-tight sm:text-4xl";

export default function GuestHome() {
  const { t } = useTranslation();
  const heroPhoto = guestDestinationPhotos.sarajevo;
  const storyPhoto = guestDestinationPhotos.oaxaca;

  return (
    <div className="home-shell min-h-screen bg-background text-accent">
      <a href="#home-content" className={`sr-only z-50 rounded-lg bg-white p-4 focus:not-sr-only focus:absolute focus:left-4 focus:top-4 ${homeFocus}`}>
        {t("home.skipToContent")}
      </a>
      <HomeHeader aboutHref="#why" />
      <main id="home-content" tabIndex={-1} className="outline-none">
        <section aria-labelledby="guest-home-title" className={`${pageWidth} grid items-center gap-8 pb-12 pt-9 sm:gap-10 sm:py-14 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16 lg:py-20`}>
          <div className="min-w-0">
            <h1 id="guest-home-title" className="max-w-[13ch] text-4xl font-semibold leading-[1.05] tracking-[-0.05em] text-accent sm:text-5xl lg:text-6xl xl:text-7xl">
              {t("landing.headline")}
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-accent/85 sm:text-lg">
              {t("landing.intro")}
            </p>
            <a href="#explore" className={`mt-7 inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-terracotta-dark px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent ${homeFocus}`}>
              {t("common.exploreTrips")}<ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <figure className="min-w-0">
            <div className="overflow-hidden rounded-[1.75rem] bg-cream shadow-soft sm:rounded-[2rem]">
              <GuestDestinationImage photo={heroPhoto} alt={t("explore.stops.sarajevo.photoAlt")} hero className="aspect-[16/11] sm:aspect-[16/11] md:aspect-[5/4]" />
            </div>
            <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold"><MapPin aria-hidden="true" className="h-4 w-4 text-terra-800" />{t("landing.sarajevoLocation")}</span>
              <GuestPhotoCredit photo={heroPhoto} />
            </figcaption>
          </figure>
        </section>

        <section id="explore" tabIndex={-1} aria-labelledby="guest-explore-title" className="scroll-mt-5 border-y border-accent/10 bg-white/70 py-12 outline-none sm:py-16 lg:py-20">
          <div className={pageWidth}>
            <div className="mb-7 max-w-2xl sm:mb-9">
              <h2 id="guest-explore-title" className={sectionTitle}>{t("common.exploreTrips")}</h2>
              <p className="mt-3 text-sm leading-relaxed text-accent/85 sm:text-base">{t("landing.exploreIntro")}</p>
              <p className="mt-2 text-sm text-accent/85">{t("landing.illustrativeTrips")}</p>
            </div>
            <ul className="grid gap-5 md:grid-cols-3 lg:gap-7">
              {demoTrips.map((trip) => <li key={trip.slug} className="min-w-0"><ExploreTripCard trip={trip} heading="h3" /></li>)}
            </ul>
          </div>
        </section>

        <section id="why" tabIndex={-1} aria-labelledby="guest-why-title" className={`${pageWidth} grid scroll-mt-5 items-center gap-8 py-12 outline-none sm:py-16 md:grid-cols-2 lg:gap-16 lg:py-20`}>
          <div className="min-w-0">
            <h2 id="guest-why-title" className={sectionTitle}>{t("landing.whyTitle")}</h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-accent/85">{t("landing.whyBody")}</p>
            <h3 className="mt-6 text-lg font-semibold">{t("landing.availableTitle")}</h3>
            <ul className="mt-3 divide-y divide-accent/10">
              {availableFeatures.map(({ icon: Icon, key }) => (
                <li key={key} className="flex items-start gap-3 py-3">
                  <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-terra-800" />
                  <div>
                    <h4 className="text-sm font-semibold">{t(`landing.available.${key}.title`)}</h4>
                    <p className="mt-1 text-sm leading-relaxed text-accent/85">{t(`landing.available.${key}.body`)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <figure className="min-w-0">
            <div className="overflow-hidden rounded-[1.75rem] bg-cream shadow-soft sm:rounded-[2rem]">
              <GuestDestinationImage photo={storyPhoto} alt={t("explore.stops.oaxaca.photoAlt")} className="aspect-[4/3]" />
            </div>
            <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold"><MapPin aria-hidden="true" className="h-4 w-4 text-terra-800" />{t("landing.oaxacaLocation")}</span>
              <GuestPhotoCredit photo={storyPhoto} />
            </figcaption>
          </figure>
        </section>

        <section aria-labelledby="guest-future-title" className="bg-cream py-12 sm:py-16 lg:py-20">
          <div className={pageWidth}>
            <h2 id="guest-future-title" className={sectionTitle}>{t("home.whatWeReExploringNext")}</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-accent/85 sm:text-base">{t("landing.futureIntro")}</p>
            <ul className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
              {futureFeatures.map(({ icon: Icon, key }) => (
                <li key={key} className="rounded-2xl border border-accent/15 bg-background p-5 sm:p-6">
                  <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-terracotta-light">
                    <Icon aria-hidden="true" className="h-5 w-5 text-terra-800" />
                  </span>
                  <h3 className="text-base font-semibold">{t(`home.${key}`)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-accent/85">{t(`landing.future.${key}`)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="guest-signup-title" className={`${pageWidth} py-12 sm:py-16 lg:py-20`}>
          <div className="rounded-[1.75rem] bg-terracotta-light p-6 sm:rounded-[2rem] sm:p-10 md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-8 lg:p-12">
            <div>
              <h2 id="guest-signup-title" className={sectionTitle}>{t("landing.signupTitle")}</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-accent/85 sm:text-base">{t("landing.signupBody")}</p>
            </div>
            <HomeAction to="/auth/signup" className="mt-6 md:mt-0">
              {t("common.createAnAccount")}<ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" />
            </HomeAction>
          </div>
        </section>
      </main>

      <footer className="border-t border-accent/15 bg-cream">
        <div className={`${pageWidth} flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-6`}>
          <Link to="/" aria-label={t("common.goNomadHome")} className={`inline-flex min-h-11 items-center gap-2 rounded-lg text-lg font-semibold tracking-tight ${homeFocus}`}>
            <Compass aria-hidden="true" className="h-6 w-6 text-terra-800" />Go Nomad.
          </Link>
          <nav aria-label={t("landing.footerNavigation")} className="flex flex-wrap gap-x-5 gap-y-1">
            <a href="#why" className={`inline-flex min-h-11 items-center rounded-lg text-sm underline-offset-4 hover:underline ${homeFocus}`}>{t("home.aboutGoNomad")}</a>
            <Link to="/policies" className={`inline-flex min-h-11 items-center rounded-lg text-sm underline-offset-4 hover:underline ${homeFocus}`}>{t("home.termsAndPolicies")}</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
