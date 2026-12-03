import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CalendarDays, Compass, Map, Plus, Route, Wallet } from "lucide-react";
import HomeHeader from "@/components/HomeHeader";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { useTrips } from "@/hooks/useTrips";
import { activeTrip, localDateKey } from "@/lib/trips";
import FeaturedTrip from "@/features/home/FeaturedTrip";
import GuestHome from "@/features/home/GuestHome";
import HomeExplore from "@/features/home/HomeExplore";
import { HomeAction, homeFocus } from "@/features/home/HomeAction";
import "@/features/home/home.css";

export default function Index() {
  const { user, loading } = useSupabaseAuth();
  return user || loading ? <AccountHome /> : <GuestHome />;
}

function AccountHome() {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useSupabaseAuth();
  const trips = useTrips();
  const today = localDateKey();
  const active = activeTrip(trips.data ?? [], today);
  const upcoming = trips.data?.filter((trip) => trip.start_date > today)
    .sort((a, b) => a.start_date.localeCompare(b.start_date) || a.id.localeCompare(b.id))[0];
  const featured = active ?? upcoming;
  const ready = !!user && !authLoading && !trips.isLoading && !trips.isError;
  const featuredId = ready ? featured?.id : undefined;
  const primaryTo = !user ? "/demo" : featuredId ? `/trip/${featuredId}` : ready ? "/trip/new" : "/trips";
  const primaryLabel = !user ? t("common.exploreTrips") : featuredId ? t("home.continuePlanning") : ready ? t("common.planATrip") : t("common.myTrips");
  return <div className="home-shell min-h-screen bg-background text-accent">
    <a href="#home-content" className="sr-only z-50 rounded-lg bg-white p-4 focus:not-sr-only focus:absolute focus:left-4 focus:top-4">{t("home.skipToContent")}</a>
    <HomeHeader />
    <main id="home-content" tabIndex={-1} className="mx-auto max-w-7xl px-5 pb-12 pt-8 outline-none sm:px-8 sm:pt-12 lg:px-10 lg:pt-14">
      <section aria-labelledby="welcome-heading" className="relative mb-8 flex items-center justify-between gap-8 sm:mb-12">
        <div className="relative z-10 max-w-2xl">
          <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-terra-800"><span className="h-px w-6 bg-terracotta-dark" aria-hidden="true" />{t("home.travelAndRemoteWork")}</p>
          <h1 id="welcome-heading" className="max-w-xl text-4xl font-semibold leading-[1.12] tracking-[-0.045em] sm:text-5xl lg:text-6xl">{user ? <>{t("home.pickUpWhere")}<br />{t("home.youLeftOff")}</> : <>{t("home.planYourNextTrip")}<br /><span className="text-terra-800">{t("home.travelAtYourOwnPace")}</span></>}</h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-accent/85 sm:text-base">{t("home.keepYourDestinationsDatesAndBudget")}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3"><HomeAction to={primaryTo}>{primaryLabel}<ArrowUpRight aria-hidden="true" className="h-4 w-4" /></HomeAction>{!user && <Link to="/auth/login" className={`inline-flex min-h-12 items-center rounded-lg px-3 text-sm font-semibold ${homeFocus}`}>{t("common.signIn")}<ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" /></Link>}{user && <HomeAction secondary to="/demo">{t("common.exploreTrips")}</HomeAction>}</div>
        </div>
        <div aria-hidden="true" className="relative hidden h-52 w-64 shrink-0 items-center justify-center lg:flex">
          <div className="absolute h-40 w-40 rounded-full bg-terracotta-light/60" />
          <svg viewBox="0 0 260 200" className="relative h-full w-full fill-none"><path d="M6 150Q62 85 132 142T254 118M12 175Q82 125 151 165T260 151" stroke="#DFC8BC" strokeWidth="1.5" /><path d="M47 143C23 41 222 57 211 121" stroke="#AD4F36" strokeWidth="1.5" strokeDasharray="4 6" /><circle cx="47" cy="143" r="5" fill="#AD4F36" /><circle cx="211" cy="121" r="5" stroke="#244956" strokeWidth="2" /><path d="m126 58 10-27 8 28-9-6z" stroke="#244956" strokeWidth="1.5" /></svg>
        </div>
      </section>

      <section aria-labelledby="trip-heading" className="mb-10 sm:mb-14">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="mb-1 text-xs font-medium text-terra-800">{user ? t("home.yourPlans") : t("home.tripPlanning")}</p><h2 id="trip-heading" className="text-xl sm:text-2xl font-semibold tracking-tight">{user ? t("home.yourNextTrip") : t("home.startPlanning")}</h2></div>{user && <Link to="/trips" aria-label={t("home.allTrips")} className={`inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold ${homeFocus}`}>{t("home.viewAll")}<ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>}</div>
        <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_19rem]">
          {authLoading || (user && trips.isLoading) ? <div role="status" className="min-h-80 rounded-3xl border border-accent/15 bg-white p-7"><p className="mb-5 font-medium">{t("home.loadingYourTrips")}</p><div aria-hidden="true" className="h-52 animate-pulse rounded-2xl bg-terracotta-light motion-reduce:animate-none" /></div>
            : user && trips.isError ? <div role="alert" className="flex min-h-80 flex-col items-start justify-center rounded-3xl border border-accent/20 bg-white p-7"><Compass aria-hidden="true" className="mb-5 h-8 w-8 text-terra-800" /><h3 className="mb-2 text-xl font-semibold">{t("home.weCouldnTLoadYourTrips")}</h3><p className="mb-6 max-w-md text-sm leading-relaxed">{t("home.checkYourConnectionAndTryAgain")}</p><button onClick={() => void trips.refetch()} disabled={trips.isFetching} className={`min-h-12 rounded-xl bg-terracotta-dark px-5 py-3 text-sm font-semibold text-white hover:bg-accent disabled:opacity-60 ${homeFocus}`}>{trips.isFetching ? t("home.retrying") : t("common.tryAgain")}</button></div>
            : ready && featured ? <FeaturedTrip trip={featured} active={!!active} />
              : <div className="home-horizon relative flex min-h-80 flex-col items-start justify-center overflow-hidden rounded-3xl border border-accent/15 p-6 sm:p-9">
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-12 h-64 w-64 rounded-full border-[26px] border-white/40" />
                <Compass aria-hidden="true" className="mb-5 h-9 w-9 stroke-[1.2] text-terra-800" />
                <h3 className="relative mb-3 max-w-md text-2xl font-semibold leading-tight sm:text-3xl">{user ? t("home.readyForAnotherTrip") : t("home.giveYourPlansAPlaceTo")}</h3>
                <p className="relative mb-6 max-w-md text-sm leading-relaxed text-accent/85">{user ? trips.data?.length ? t("home.youHaveNoTripsInProgress") : t("home.youHavenTSavedAnyTrips") : t("home.chooseADestinationSetYourDates")}</p>
                <HomeAction to={user ? "/trip/new" : "/auth/signup"} className="relative">{user ? trips.data?.length ? t("common.createATrip") : t("home.createYourFirstTrip") : t("common.createAnAccount")}<Plus aria-hidden="true" className="h-4 w-4" /></HomeAction>
              </div>}
          <aside aria-labelledby="organize-heading" className="flex min-w-0 flex-col rounded-3xl border border-accent/15 bg-cream p-6">
            <h3 id="organize-heading" className="mb-3 flex items-center gap-2 text-lg font-semibold"><Route aria-hidden="true" className="h-5 w-5 stroke-[1.4] text-[#244956]" />{t("home.whatYouCanPlan")}</h3>

            <div className="space-y-1">{[
              { icon: Map, title: t("common.destinations"), text: t("home.keepTrackOfWhereYouRe"), to: user ? "/trips" : "/auth/signup" },
              { icon: CalendarDays, title: t("home.travelDates"), text: t("home.reviewAndUpdateYourTravelDates"), to: featuredId ? `/trip/${featuredId}` : user ? "/trip/new" : "/auth/signup" },
              { icon: Wallet, title: t("home.budget"), text: t("home.reviewYourPlannedSpending"), to: featuredId ? `/trip/${featuredId}` : user ? "/trips" : "/auth/signup" },
            ].map(({ icon: Icon, title, text, to }) => <Link key={title} to={to} className={`group flex min-h-16 items-center gap-3 rounded-xl py-3 ${homeFocus}`}><Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-terra-800" /><div className="min-w-0 flex-1"><span className="block text-sm font-semibold group-hover:underline">{title}</span><span className="block text-xs leading-relaxed text-accent/80">{text}</span></div><ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" /></Link>)}</div>
            {user && <HomeAction secondary to="/trip/new" className="mt-5 w-full"><Plus aria-hidden="true" className="h-4 w-4" />{t("home.newTrip")}</HomeAction>}
          </aside>
        </div>
      </section>
      <HomeExplore />
      <footer className="mt-10 flex flex-col gap-2 border-t border-accent/10 pt-6 text-xs text-accent/80 sm:flex-row sm:justify-between"><p className="font-semibold">Go Nomad</p><Link to="/policies" className={`inline-flex min-h-11 items-center self-start rounded-lg underline underline-offset-4 ${homeFocus}`}>{t("home.termsAndPolicies")}</Link></footer>
    </main>
  </div>;
}
