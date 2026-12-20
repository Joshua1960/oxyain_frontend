import React from "react";
import Image from "next/image";
import type { SportDiscipline } from "@/lib/game/rules";

const SPORT_ASSETS: Record<
  SportDiscipline,
  { src: string; width: number; height: number; positionClass: string }
> = {
  racing: {
    src: "/images/crhox/car-racing.png",
    width: 209,
    height: 139,
    positionClass: "right-0 bottom-0 h-[82%] w-auto",
  },
  sprinting: {
    src: "/images/crhox/sprints.png",
    width: 179,
    height: 164,
    positionClass: "right-0 bottom-0 h-[96%] w-auto",
  },
  hurdles: {
    src: "/images/crhox/bike-racing.png",
    width: 170,
    height: 170,
    positionClass: "right-0 bottom-0 h-[96%] w-auto",
  },
};

/**
 * Exact illustration + confetti overlay assets for the 3D Racing sport cards.
 */
export function ArenaSportArtwork({
  discipline,
}: {
  discipline: SportDiscipline;
}) {
  const asset = SPORT_ASSETS[discipline];

  return (
    <>
      <Image
        src="/images/crhox/confetti.png"
        alt=""
        width={177}
        height={141}
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-1 h-[84%] w-auto object-contain opacity-90 select-none"
      />
      <Image
        src={asset.src}
        alt=""
        width={asset.width}
        height={asset.height}
        loading="eager"
        aria-hidden="true"
        className={`pointer-events-none absolute object-contain select-none drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)] ${asset.positionClass}`}
      />
    </>
  );
}

export function CompassBadgeIcon({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 36 36" className={className}>
      <circle cx="18" cy="18" r="16" fill="#0A84FF" />
      <circle cx="18" cy="18" r="13" fill="#38BDF8" opacity="0.35" />
      <polygon points="18,7 22,18 18,16 14,18" fill="#FF453A" />
      <polygon points="18,29 22,18 18,20 14,18" fill="#FFFFFF" />
      <circle cx="18" cy="18" r="2.2" fill="#0B1620" />
    </svg>
  );
}

export function MicroscopeBadgeIcon({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 36 36" className={className}>
      <rect x="8" y="29" width="20" height="4" rx="2" fill="#E5E7EB" />
      <path d="M22 10 C27 12, 28 24, 22 29" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <rect x="13" y="6" width="6" height="14" rx="2" transform="rotate(24 16 13)" fill="#60A5FA" />
      <rect x="10" y="22" width="12" height="3" rx="1.5" fill="#1E293B" />
    </svg>
  );
}
