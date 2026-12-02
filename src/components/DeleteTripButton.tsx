import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { deleteTrip, TripError, type Trip } from "@/lib/trips";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";

export default function DeleteTripButton({ trip }: { trip: Trip }) {
  const { t } = useTranslation();
  const { user } = useSupabaseAuth();
  const cache = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const locked = useRef(false);
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);

  async function confirm() {
    if (locked.current || !user) return;
    locked.current = true;
    setDeleting(true);
    setError(null);
    try {
      await deleteTrip(user.id, trip.id);
      if (!active.current) return;
      await Promise.all([
        cache.cancelQueries({ queryKey: ["trips", user.id] }),
        cache.cancelQueries({ queryKey: ["trip-cover", user.id, trip.id] }),
      ]);
      if (!active.current) return;
      cache.removeQueries({ queryKey: ["trip-cover", user.id, trip.id] });
      cache.setQueryData<Trip[]>(["trips", user.id], (trips) => trips?.filter((item) => item.id !== trip.id));
      cache.setQueryData(["trips", user.id, trip.id], null);
      navigate("/trips", { replace: true });
      void cache.invalidateQueries({ queryKey: ["trips", user.id] });
    } catch (failure) {
      if (active.current) setError(failure instanceof TripError ? `trips.${failure.code}` : "trips.deleteFailed");
    } finally {
      locked.current = false;
      if (active.current) setDeleting(false);
    }
  }

  return <AlertDialog open={open} onOpenChange={(next) => {
    if (!locked.current) { setOpen(next); setError(null); }
  }}>
    <AlertDialogTrigger asChild><Button variant="outline" className="mb-4 ml-2">{t("trips.deleteTrip")}</Button></AlertDialogTrigger>
    <AlertDialogContent aria-busy={deleting}>
      <AlertDialogTitle>{t("trips.deleteTitle", { destination: trip.destination })}</AlertDialogTitle>
      <AlertDialogDescription>
        {t("trips.deleteDescription", { destination: trip.destination })}
      </AlertDialogDescription>
      {error && <p role="alert">{t(error)}</p>}
      {deleting && <p role="status">{t("trips.deletingTrip")}</p>}
      <AlertDialogFooter>
        <AlertDialogCancel disabled={deleting}>{t("trips.cancel")}</AlertDialogCancel>
        <Button variant="destructive" disabled={deleting} onClick={() => void confirm()}>{t("trips.confirmDeletion")}</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}
