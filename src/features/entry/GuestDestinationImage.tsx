import { useTranslation } from "react-i18next";
import { useState } from "react";
import { MapPin } from "lucide-react";
import { homeFocus } from "@/features/home/HomeAction";
import { cn } from "@/lib/utils";
import type { GuestDestinationPhoto } from "./guest-destination-photos";

export function GuestDestinationImage({ photo, alt = "", hero = false, className }: { photo: GuestDestinationPhoto; alt?: string; hero?: boolean; className?: string }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);

  return (
    <div className={cn(
      "relative grid w-full place-items-center overflow-hidden bg-gradient-to-br from-cream to-terracotta-light",
      hero ? "aspect-[4/3] sm:aspect-[16/9]" : "aspect-[16/10]",
      className,
    )}>
      {failed ? (
        <div className="flex flex-col items-center gap-2 p-4 text-center text-sm text-accent">
          <MapPin aria-hidden="true" className="h-6 w-6 text-terra-800" />{t("explore.photoUnavailable")}</div>
      ) : (
        <img
          src={photo.src}
          alt={alt}
          loading={hero ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </div>
  );
}

export function GuestPhotoCredit({ photo }: { photo: GuestDestinationPhoto }) {
  const { t } = useTranslation();
  return (
    <a
      href={photo.sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-block rounded-sm text-xs text-accent/85 underline decoration-accent/30 underline-offset-2 hover:text-accent ${homeFocus}`}
    >
      {t("explore.photoCredit", { photographer: photo.photographer })}
    </a>
  );
}
