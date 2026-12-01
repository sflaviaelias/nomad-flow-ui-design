import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { HomeAction, homeFocus } from "@/features/home/HomeAction";
import { tripBudget, tripDate, tripDuration } from "@/lib/trip-presentation";
import EntryLayout from "./EntryLayout";
import { demoTripDates, demoTrips } from "./demo-trip";

function DateRange({ startDate, endDate }: { startDate: string; endDate: string }) {
  return (
    <>
      <time dateTime={startDate}>{tripDate(startDate)}</time>
      {" a "}
      <time dateTime={endDate}>{tripDate(endDate)}</time>
    </>
  );
}

export default function DemoTripPage() {
  const { slug, stopSlug } = useParams();
  const { user } = useSupabaseAuth();
  const heading = useRef<HTMLHeadingElement>(null);
  const trip = demoTrips.find((example) => example.slug === slug);
  const stop = stopSlug ? trip?.stops.find((destination) => destination.slug === stopSlug) : trip?.stops[0];

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [slug, stopSlug]);

  if (!trip || !stop) {
    return (
      <EntryLayout title="Exemplo não encontrado" description="Escolha um dos roteiros da coleção.">
        <HomeAction to="/demo">Ver viagens de exemplo</HomeAction>
      </EntryLayout>
    );
  }

  const { startDate, endDate } = demoTripDates(trip);
  const totalBudget = trip.stops.reduce((total, destination) => total + destination.budget, 0);

  return (
    <EntryLayout
      title={trip.title}
      eyebrow="Demonstração · Somente leitura"
      description={trip.description}
    >
      <Link to="/demo" className={`mb-5 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold ${homeFocus}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Todas as viagens de exemplo
      </Link>
      <article aria-label="Viagem de demonstração">
        <p className="mb-5 rounded-xl bg-cream p-4 text-sm leading-relaxed">
          <strong>Dados fictícios.</strong> O roteiro, as datas, os valores e as notas são exemplos. Nenhum dado é copiado para sua conta.
        </p>
        <h2 className="mb-3 text-lg font-semibold">Resumo da viagem</h2>
        <dl className="mb-6 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-semibold">{tripDuration(startDate, endDate)}</dt>
            <dd><DateRange startDate={startDate} endDate={endDate} /></dd>
          </div>
          <div>
            <dt className="font-semibold">Orçamento total fictício</dt>
            <dd>{tripBudget(totalBudget, trip.currency)}</dd>
          </div>
        </dl>

        {trip.stops.length > 1 && (
          <nav aria-label="Paradas do roteiro" className="mb-4">
            <ul className="flex flex-wrap gap-2">
              {trip.stops.map((destination) => (
                <li key={destination.slug}>
                  <Link
                    to={`/demo/${trip.slug}/${destination.slug}`}
                    aria-current={destination === stop ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-xl border border-accent/30 px-3 text-sm font-medium ${homeFocus} ${destination === stop ? "bg-accent text-white" : "hover:bg-cream"}`}
                  >
                    {destination.destination}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <Card className="rounded-2xl border-accent/15 bg-cream text-accent">
          <CardContent className="space-y-3 p-5 text-sm leading-relaxed">
            <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold">{stop.destination}</h2>
            <p><DateRange startDate={stop.startDate} endDate={stop.endDate} /></p>
            {trip.stops.length > 1 && (
              <p>Orçamento fictício da parada · {tripBudget(stop.budget, trip.currency)}</p>
            )}
            <p><strong>Notas do exemplo.</strong> {stop.notes}</p>
          </CardContent>
        </Card>
      </article>
      <div className="mt-7 border-t border-accent/15 pt-6">
        <h2 className="mb-2 text-lg font-semibold">Planeje uma viagem pessoal</h2>
        <p className="mb-4 text-sm leading-relaxed">
          {user
            ? "Comece uma viagem pessoal em branco. Este exemplo continua separado dos seus dados."
            : "Entre ou crie uma conta para planejar e salvar suas próprias viagens."}
        </p>
        {user ? (
          <HomeAction to="/trip/new">
            Criar uma viagem pessoal <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </HomeAction>
        ) : (
          <div className="flex flex-wrap gap-3">
            <HomeAction to="/auth/signup" state={{ from: { pathname: "/trip/new" } }}>Criar conta</HomeAction>
            <HomeAction secondary to="/auth/login" state={{ from: { pathname: "/trip/new" } }}>Entrar</HomeAction>
          </div>
        )}
      </div>
    </EntryLayout>
  );
}
