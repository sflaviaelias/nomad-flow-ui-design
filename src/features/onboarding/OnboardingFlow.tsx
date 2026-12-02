import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin, Wallet } from "lucide-react";
import EntryLayout from "@/features/entry/EntryLayout";
import { EntryButton } from "@/features/entry/EntryControls";
import { homeFocus } from "@/features/home/HomeAction";

export default function OnboardingFlow({ onFinish }: { onFinish?: () => void }) {
  const [step, setStep] = useState(1);
  const heading = useRef<HTMLHeadingElement>(null);
  const navigate = useNavigate();
  function finish(path: string) {
    try { onFinish?.(); } catch { /* An optional local flag must never block navigation. */ }
    navigate(path, { replace: true });
  }
  function next() { setStep(2); requestAnimationFrame(() => heading.current?.focus()); }
  return <EntryLayout title={step === 1 ? "Plan a trip" : "Explore trips"} description="See how Go Nomad brings the essentials of trip planning together.">
    <div className="mb-6 flex items-center justify-between gap-4"><nav aria-label="Introduction progress" className="text-xs font-semibold uppercase tracking-[0.15em] text-terra-800">{step} of 2</nav><button type="button" onClick={() => finish("/")} className={`min-h-11 rounded-lg px-2 text-sm underline underline-offset-4 ${homeFocus}`}>Skip introduction</button></div>
    <h2 ref={heading} tabIndex={-1} className="mb-4 text-2xl font-semibold outline-none">{step === 1 ? "Start with the essentials" : "Browse in Explore mode"}</h2>
    {step === 1 ? <><p className="mb-6 text-sm leading-relaxed text-accent/85">Plan the basics before filling in the details.</p><ul className="mb-7 space-y-4">{[{ icon: MapPin, text: "Choose your next destination." }, { icon: CalendarDays, text: "Set your travel dates." }, { icon: Wallet, text: "Set a budget that works for you." }].map(({ icon: Icon, text }) => <li key={text} className="flex items-start gap-3 text-sm leading-relaxed"><Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-[#244956]" />{text}</li>)}</ul><EntryButton onClick={next} className="w-full">Continue<ArrowRight aria-hidden="true" className="h-4 w-4" /></EntryButton></>
      : <><p className="mb-5 text-sm leading-relaxed text-accent/85">Browse itineraries and see how their stops, dates, and budgets fit together.</p><p className="mb-7 rounded-xl bg-cream p-4 text-sm leading-relaxed">Create an account when you’re ready to save your own plans.</p><EntryButton onClick={() => finish("/demo")} className="w-full">Explore trips<ArrowRight aria-hidden="true" className="h-4 w-4" /></EntryButton><button type="button" onClick={() => { setStep(1); requestAnimationFrame(() => heading.current?.focus()); }} className={`mt-3 min-h-11 w-full rounded-lg text-sm underline underline-offset-4 ${homeFocus}`}>Back</button></>}
    <Link to="/auth/access" className={`mt-5 flex min-h-11 items-center justify-center rounded-lg text-sm font-semibold ${homeFocus}`}>Sign in or create an account</Link>
  </EntryLayout>;
}
