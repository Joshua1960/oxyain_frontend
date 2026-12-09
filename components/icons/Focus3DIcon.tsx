import React from "react";

/**
 * Bespoke studio-lit 3D optical aperture glass lens icon representing Deep Focus.
 * Matches the translucent frosted-glass & cobalt-rim lighting of the other 3D icons.
 */
export function Focus3DIcon({ className = "w-12 h-12" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 96"
      fill="none"
      className={className}
    >
      <defs>
        <radialGradient id="focusBg" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#162844" />
          <stop offset="100%" stopColor="#0A111A" />
        </radialGradient>
        <linearGradient id="focusOuterRing" x1="16" y1="16" x2="80" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="45%" stopColor="#8CA4C4" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#0A84FF" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id="focusInnerGlass" x1="28" y1="24" x2="68" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D7ECFF" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#264C80" stopOpacity="0.35" />
        </linearGradient>
        <radialGradient id="focusCore" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#8FE3FF" />
          <stop offset="45%" stopColor="#0A84FF" />
          <stop offset="100%" stopColor="#0B2E6B" />
        </radialGradient>
      </defs>

      <circle cx="48" cy="48" r="46" fill="url(#focusBg)" />

      {/* Outer Frosted Titanium Ring */}
      <circle
        cx="48"
        cy="48"
        r="31"
        stroke="url(#focusOuterRing)"
        strokeWidth="6.5"
      />

      {/* Mid Frosted Glass Aperture */}
      <circle
        cx="48"
        cy="48"
        r="20.5"
        fill="url(#focusInnerGlass)"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.5"
      />

      {/* Luminous Cobalt Focal Sphere */}
      <circle cx="48" cy="48" r="10.5" fill="url(#focusCore)" />

      {/* Studio Specular Highlight */}
      <ellipse
        cx="44.5"
        cy="43.5"
        rx="4"
        ry="2.3"
        transform="rotate(-25 44.5 43.5)"
        fill="white"
        fillOpacity="0.75"
      />
    </svg>
  );
}
