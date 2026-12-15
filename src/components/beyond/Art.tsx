import { MapPin } from "lucide-react";

import delma from "@/assets/art/delma.jpg.asset.json";
import delmaHouse from "@/assets/art/delmaHouse.jpg.asset.json";
import liwa from "@/assets/art/liwa.jpg.asset.json";
import liwaPalms from "@/assets/art/liwaPalms.jpg.asset.json";
import mirfa from "@/assets/art/mirfa.jpg.asset.json";
import mirfaKites from "@/assets/art/mirfaKites.jpg.asset.json";
import moreeb from "@/assets/art/moreeb.jpg.asset.json";
import moreebCamp from "@/assets/art/moreebCamp.jpg.asset.json";
import sby from "@/assets/art/sby.jpg.asset.json";
import sbyMangrove from "@/assets/art/sbyMangrove.jpg.asset.json";
import zayed from "@/assets/art/zayed.jpg.asset.json";
import zayedCamels from "@/assets/art/zayedCamels.jpg.asset.json";
import type { ArtKey } from "@/lib/editorial";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { cn } from "@/lib/utils";

const ART: Record<ArtKey, string> = {
  liwa: liwa.url,
  liwaPalms: liwaPalms.url,
  moreeb: moreeb.url,
  moreebCamp: moreebCamp.url,
  zayed: zayed.url,
  zayedCamels: zayedCamels.url,
  sby: sby.url,
  sbyMangrove: sbyMangrove.url,
  delma: delma.url,
  delmaHouse: delmaHouse.url,
  mirfa: mirfa.url,
  mirfaKites: mirfaKites.url,
};

/**
 * Artwork for a place. These are illustrations standing in for real photographs, so the
 * frame can carry an "Illustration" tag; a place with no artwork gets a plain tonal panel.
 */
export function Art({
  image,
  alt,
  className,
  eager = false,
  tag = false,
}: {
  image: ArtKey | undefined;
  alt: string;
  className?: string;
  eager?: boolean;
  tag?: boolean;
}) {
  const { t } = useI18n();
  return (
    <span className={cn("relative block overflow-hidden bg-card", className)}>
      {image ? (
        <img
          src={ART[image]}
          alt={alt}
          width={1200}
          height={800}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center bg-secondary text-secondary-foreground">
          <MapPin className="size-8" aria-hidden="true" />
        </span>
      )}
      {image && tag && (
        <span className="absolute end-3 top-3 rounded-full bg-background px-2.5 py-1 text-xs font-semibold leading-none text-foreground">
          {t("illustration")}
        </span>
      )}
    </span>
  );
}
