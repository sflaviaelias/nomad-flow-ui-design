import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Compass } from "lucide-react";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { HomeAction, homeFocus } from "@/features/home/HomeAction";
import EntryLayout from "@/features/entry/EntryLayout";
import { safeAuthReturn } from "./return-path";

export default function AuthAccessScreen() {
  const { user, loading } = useSupabaseAuth();
  const { state } = useLocation();
  return <EntryLayout title="Welcome to Go Nomad" description="Browse itineraries or sign in to plan your own trip.">
    <Compass aria-hidden="true" className="mb-5 h-8 w-8 stroke-[1.3] text-[#244956]" />
    <h2 className="mb-2 text-xl font-semibold">Get started</h2>
    <div className="grid gap-3" aria-busy={loading}>
      <HomeAction to="/demo" className="w-full">Explore trips<ArrowUpRight aria-hidden="true" className="h-4 w-4" /></HomeAction>
      <p className="mb-2 text-center text-xs leading-relaxed text-accent/80">No account needed</p>
      {loading ? <p role="status" className="py-3 text-sm">Checking your session…</p> : user ? <HomeAction secondary to={safeAuthReturn(state)}>Continue to my account</HomeAction> : <><HomeAction secondary to="/auth/login" state={state}>Sign in</HomeAction><HomeAction secondary to="/auth/signup" state={state}>Create an account</HomeAction></>}
    </div>
    <Link to="/onboarding" className={`mt-6 inline-flex min-h-11 items-center rounded-lg text-sm font-medium underline underline-offset-4 ${homeFocus}`}>How Go Nomad works</Link>
  </EntryLayout>;
}
