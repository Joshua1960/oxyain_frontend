import React from "react";
import type { SportDiscipline } from "@/lib/game/rules";
import { RacingSport3DSvg } from "@/components/icons/Racing3DIllustrations";

const SPORT_POSITIONS: Record<SportDiscipline, string> = {
  racing: "right-1 bottom-0.5 h-[88%] w-[56%]",
  sprinting: "right-1 bottom-0 h-[98%] w-[52%]",
  bike: "right-1 bottom-0.5 h-[94%] w-[56%]",
};

/**
 * High-quality inline 3D SVG artwork + crisp geometric sparkles for the 3D Racing sport cards.
 */
export function ArenaSportArtwork({
  discipline,
}: {
  discipline: SportDiscipline;
}) {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute right-2 top-1 h-[84%] w-auto opacity-65 select-none"
      >
        <path d="M22 22l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#FFFFFF" fillOpacity="0.8" />
        <path d="M96 18l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2z" fill="#FFA365" fillOpacity="0.85" />
        <circle cx="48" cy="14" r="3" fill="#FFFFFF" fillOpacity="0.55" />
        <circle cx="108" cy="48" r="2.5" fill="#FFFFFF" fillOpacity="0.5" />
        <rect x="74" y="8" width="8" height="4" rx="2" transform="rotate(28 74 8)" fill="#FFA365" fillOpacity="0.65" />
      </svg>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute flex items-end justify-end select-none ${SPORT_POSITIONS[discipline]}`}
      >
        <RacingSport3DSvg
          discipline={discipline}
          className="h-full w-full object-contain"
        />
      </div>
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
