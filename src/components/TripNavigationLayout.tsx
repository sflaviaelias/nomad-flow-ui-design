import { useRef } from "react";
import { Outlet, useOutletContext } from "react-router-dom";

type TripOrigin = { entryKey: string; tripId: string };

export default function TripNavigationLayout() {
  const origin = useRef<TripOrigin | null>(null);
  return <Outlet context={origin} />;
}

export function useTripOrigin() {
  return useOutletContext<{ current: TripOrigin | null }>();
}
