"use client";

import React, { useId } from "react";
import type { SportDiscipline } from "@/lib/game/rules";

interface SvgProps {
  className?: string;
}

/**
 * High-detail 3D-shaded GT supercar SVG illustration.
 * Uses unique per-instance IDs via useId() so multiple renders never collide.
 */
export function CarRacing3DSvg({ className = "w-full h-full" }: SvgProps) {
  const uid = useId().replace(/:/g, "");
  const id = (name: string) => `car-${uid}-${name}`;

  return (
    <svg
      viewBox="0 0 260 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={id("bodyTop")} x1="40" y1="55" x2="215" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFC89E" />
          <stop offset="32%" stopColor="#FFA365" />
          <stop offset="78%" stopColor="#D96B27" />
          <stop offset="100%" stopColor="#8C3E11" />
        </linearGradient>
        <linearGradient id={id("bodyDark")} x1="25" y1="95" x2="235" y2="145" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#323746" />
          <stop offset="50%" stopColor="#171A22" />
          <stop offset="100%" stopColor="#090A0E" />
        </linearGradient>
        <linearGradient id={id("sidePanel")} x1="60" y1="88" x2="210" y2="126" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF914D" />
          <stop offset="45%" stopColor="#E06A22" />
          <stop offset="100%" stopColor="#262934" />
        </linearGradient>
        <linearGradient id={id("glass")} x1="92" y1="56" x2="178" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
          <stop offset="18%" stopColor="#6E85A3" />
          <stop offset="52%" stopColor="#1D2738" />
          <stop offset="100%" stopColor="#090C12" />
        </linearGradient>
        <linearGradient id={id("glassSheen")} x1="96" y1="58" x2="152" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("wing")} x1="178" y1="40" x2="236" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3D4354" />
          <stop offset="55%" stopColor="#191C24" />
          <stop offset="100%" stopColor="#090A0D" />
        </linearGradient>
        <linearGradient id={id("headlight")} x1="18" y1="108" x2="72" y2="126" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#FFD2A6" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFA365" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id("tire")} cx="50%" cy="42%" r="55%">
          <stop offset="0%" stopColor="#343842" />
          <stop offset="68%" stopColor="#15171D" />
          <stop offset="100%" stopColor="#060709" />
        </radialGradient>
        <radialGradient id={id("rim")} cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="38%" stopColor="#B8C0CF" />
          <stop offset="78%" stopColor="#4B5263" />
          <stop offset="100%" stopColor="#1A1D24" />
        </radialGradient>
        <linearGradient id={id("groundGlow")} x1="25" y1="148" x2="238" y2="148" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFA365" stopOpacity="0" />
          <stop offset="48%" stopColor="#FFA365" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#FFA365" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Aerodynamic speed trails */}
      <g opacity="0.65" strokeLinecap="round">
        <path d="M18 68H66" stroke="#FFA365" strokeWidth="2.2" strokeOpacity="0.45" />
        <path d="M8 82H48" stroke="#FFFFFF" strokeWidth="1.6" strokeOpacity="0.35" />
        <path d="M214 78H252" stroke="#FFA365" strokeWidth="2" strokeOpacity="0.4" />
        <path d="M196 146H248" stroke="#FFFFFF" strokeWidth="1.8" strokeOpacity="0.28" />
        <path d="M14 146H68" stroke="#FFA365" strokeWidth="1.8" strokeOpacity="0.35" />
      </g>

      {/* Ground track glow & perspective ellipse */}
      <ellipse cx="132" cy="148" rx="108" ry="13" fill="#000000" fillOpacity="0.48" />
      <path d="M28 148 Q132 158 236 148" stroke={`url(#${id("groundGlow")})`} strokeWidth="2.5" strokeLinecap="round" />

      {/* Rear wheel far hint */}
      <ellipse cx="198" cy="126" rx="18" ry="22" fill="#090A0D" />

      {/* Headlight ambient beam */}
      <path d="M40 116 L2 104 L6 138 L46 130 Z" fill={`url(#${id("headlight")})`} opacity="0.55" />

      {/* Raised Carbon GT Rear Wing */}
      <g>
        <path d="M196 86 L204 60 L212 60 L206 86 Z" fill="#171A22" />
        <path d="M178 82 L187 58 L195 58 L187 82 Z" fill="#232733" />
        <path d="M174 58 L224 44 C228 43 233 46 232 51 L228 60 L176 66 Z" fill={`url(#${id("wing")})`} />
        <path d="M176 58 L225 45 L228 48 L178 61 Z" fill="#FFA365" />
        <path d="M222 43 L236 47 L232 67 L218 63 Z" fill="#0F1117" stroke="#FFA365" strokeWidth="1.3" strokeLinejoin="round" />
      </g>

      {/* Underbody carbon splitter & diffuser skirt */}
      <path
        d="M28 124 L42 135 L108 139 L174 136 L224 128 L230 116 L216 108 L40 112 Z"
        fill={`url(#${id("bodyDark")})`}
      />

      {/* Main sculpted 3D GT chassis */}
      <path
        d="M29 116 C32 101 50 92 78 87 L106 67 C124 55 154 53 182 64 L214 78 C227 84 234 94 232 108 L225 120 L182 128 L96 130 L34 125 Z"
        fill={`url(#${id("bodyTop")})`}
      />

      {/* Specular hood & roofline crease */}
      <path
        d="M36 108 C48 96 68 90 88 86 C112 69 138 58 172 62 C152 57 124 59 102 72 L78 89 C56 93 42 100 36 108 Z"
        fill="#FFFFFF"
        fillOpacity="0.42"
      />

      {/* Side sculpted aerodynamic intake channel */}
      <path
        d="M72 110 C98 103 136 96 176 94 L196 104 L182 119 L82 123 Z"
        fill={`url(#${id("sidePanel")})`}
      />
      <path
        d="M118 108 L168 97 C174 96 177 101 174 106 L160 116 L112 118 C110 114 113 110 118 108 Z"
        fill="#0D0F15"
      />
      <path d="M122 112 L168 102" stroke="#FFA365" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.85" />

      {/* Center racing stripe */}
      <path
        d="M44 107 C64 94 84 89 96 86 L112 72 L120 71 L104 88 C90 92 70 98 52 110 Z"
        fill="#FFFFFF"
        fillOpacity="0.82"
      />

      {/* Tinted panoramic cockpit glass */}
      <path
        d="M84 86 C99 70 120 60 148 59 C165 59 179 65 190 75 L162 85 L108 89 Z"
        fill={`url(#${id("glass")})`}
        stroke="#0E1117"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Glass specular reflection */}
      <path
        d="M97 82 C110 70 127 63 149 62 L144 74 C128 74 112 77 97 82 Z"
        fill={`url(#${id("glassSheen")})`}
      />
      {/* A-pillar & B-pillar */}
      <path d="M138 60 L144 86" stroke="#0C0F14" strokeWidth="3" strokeLinecap="round" />

      {/* Side mirror */}
      <path d="M97 88 L108 82 L114 86 L104 92 Z" fill="#181C24" />
      <path d="M100 88 L109 84" stroke="#FFA365" strokeWidth="1.2" strokeLinecap="round" />

      {/* Sharp front LED headlight & grille */}
      <path d="M35 107 C45 101 58 98 69 98 L61 107 C51 108 42 110 35 112 Z" fill="#FFFFFF" />
      <path d="M39 109 C48 104 58 102 65 102" stroke="#FFA365" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M31 120 L58 122 L54 130 L34 128 Z" fill="#0A0C10" />
      <path d="M34 126 L56 128" stroke="#FFA365" strokeWidth="1.4" strokeLinecap="round" />

      {/* Rear tail light bar & side vent */}
      <path d="M214 88 L231 92 L229 99 L212 95 Z" fill="#FF453A" />
      <path d="M214 91 L230 95" stroke="#FFD6D3" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M214 116 L228 113 L225 123 L210 126 Z" fill="#0B0D12" />

      {/* Front Wheel (3D tilted perspective) */}
      <g transform="translate(76, 128)">
        <ellipse cx="0" cy="0" rx="22" ry="23" fill={`url(#${id("tire")})`} stroke="#050608" strokeWidth="1.5" />
        <ellipse cx="0" cy="0" rx="16.5" ry="17.2" fill="none" stroke="#FFA365" strokeWidth="1.8" strokeOpacity="0.9" />
        <ellipse cx="0" cy="0" rx="14" ry="14.5" fill="#1C2029" />
        <g stroke={`url(#${id("rim")})`} strokeWidth="2.8" strokeLinecap="round">
          <line x1="0" y1="-13" x2="0" y2="13" />
          <line x1="-12" y1="-6" x2="12" y2="6" />
          <line x1="-12" y1="6" x2="12" y2="-6" />
          <line x1="-6" y1="-12" x2="6" y2="12" />
          <line x1="6" y1="-12" x2="-6" y2="12" />
        </g>
        <circle cx="0" cy="0" r="4.8" fill="#FFA365" stroke="#111318" strokeWidth="1.4" />
        <circle cx="-1.3" cy="-1.3" r="1.4" fill="#FFFFFF" fillOpacity="0.85" />
      </g>

      {/* Rear Wheel (3D tilted perspective) */}
      <g transform="translate(184, 124)">
        <ellipse cx="0" cy="0" rx="23" ry="24.5" fill={`url(#${id("tire")})`} stroke="#050608" strokeWidth="1.5" />
        <ellipse cx="0" cy="0" rx="17.2" ry="18.2" fill="none" stroke="#FFA365" strokeWidth="1.9" strokeOpacity="0.9" />
        <ellipse cx="0" cy="0" rx="14.6" ry="15.4" fill="#1C2029" />
        <g stroke={`url(#${id("rim")})`} strokeWidth="2.9" strokeLinecap="round">
          <line x1="0" y1="-14" x2="0" y2="14" />
          <line x1="-13" y1="-6" x2="13" y2="6" />
          <line x1="-13" y1="6" x2="13" y2="-6" />
          <line x1="-6" y1="-13" x2="6" y2="13" />
          <line x1="6" y1="-13" x2="-6" y2="13" />
        </g>
        <circle cx="0" cy="0" r="5" fill="#FFA365" stroke="#111318" strokeWidth="1.4" />
        <circle cx="-1.4" cy="-1.4" r="1.5" fill="#FFFFFF" fillOpacity="0.85" />
      </g>
    </svg>
  );
}

/**
 * High-detail 3D-shaded athletic sprinter mid-stride SVG illustration.
 */
export function SprintRunner3DSvg({ className = "w-full h-full" }: SvgProps) {
  const uid = useId().replace(/:/g, "");
  const id = (name: string) => `sprint-${uid}-${name}`;

  return (
    <svg
      viewBox="0 0 240 210"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={id("skin")} x1="90" y1="30" x2="165" y2="160" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A96C4A" />
          <stop offset="42%" stopColor="#7C472B" />
          <stop offset="100%" stopColor="#3B1E11" />
        </linearGradient>
        <linearGradient id={id("skinLight")} x1="115" y1="22" x2="178" y2="130" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D3956E" />
          <stop offset="48%" stopColor="#9B5E3C" />
          <stop offset="100%" stopColor="#4F2916" />
        </linearGradient>
        <linearGradient id={id("singlet")} x1="96" y1="54" x2="152" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFD1AD" />
          <stop offset="35%" stopColor="#FFA365" />
          <stop offset="82%" stopColor="#D96B27" />
          <stop offset="100%" stopColor="#80370F" />
        </linearGradient>
        <linearGradient id={id("shorts")} x1="88" y1="98" x2="145" y2="134" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B4152" />
          <stop offset="55%" stopColor="#171B24" />
          <stop offset="100%" stopColor="#090A0E" />
        </linearGradient>
        <linearGradient id={id("track")} x1="25" y1="168" x2="225" y2="168" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFA365" stopOpacity="0" />
          <stop offset="35%" stopColor="#FFA365" stopOpacity="0.65" />
          <stop offset="72%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFA365" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("shoe")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#FFA365" />
          <stop offset="100%" stopColor="#C95F1D" />
        </linearGradient>
      </defs>

      {/* Track lane perspective & motion lines */}
      <ellipse cx="122" cy="180" rx="88" ry="12" fill="#000000" fillOpacity="0.45" />
      <path d="M22 178 L218 164" stroke={`url(#${id("track")})`} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M36 190 L226 176" stroke={`url(#${id("track")})`} strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />

      {/* Speed arcs behind athlete */}
      <g strokeLinecap="round">
        <path d="M22 92 C48 86 68 88 84 96" stroke="#FFA365" strokeWidth="2.6" strokeOpacity="0.55" />
        <path d="M12 114 C44 108 66 112 78 120" stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.38" />
        <path d="M32 66 C56 62 72 64 88 70" stroke="#FFFFFF" strokeWidth="1.8" strokeOpacity="0.3" />
      </g>

      {/* Back arm swinging back */}
      <path
        d="M114 70 L82 94 L60 88"
        stroke={`url(#${id("skin")})`}
        strokeWidth="12.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="58" cy="87" r="6" fill="#7C472B" />

      {/* Back leg pushing off track */}
      <path
        d="M108 118 L76 146 L48 166"
        stroke={`url(#${id("skin")})`}
        strokeWidth="15.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Rear running spike */}
      <path d="M36 174 L56 158 L62 167 L42 180 Z" fill={`url(#${id("shoe")})`} />
      <path d="M38 179 L56 168" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />

      {/* Front leg thigh + shin bent powerfully forward */}
      <path
        d="M128 116 L162 126 L150 166"
        stroke={`url(#${id("skinLight")})`}
        strokeWidth="17"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Specular muscle highlight on thigh */}
      <path
        d="M134 114 L158 121"
        stroke="#FFFFFF"
        strokeOpacity="0.28"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Front running spike */}
      <path d="M144 166 L176 168 L178 177 L142 176 Z" fill={`url(#${id("shoe")})`} />
      <path d="M146 175 L176 176" stroke="#181A20" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M153 169 L169 170" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />

      {/* Aerodynamic compression shorts */}
      <path
        d="M96 101 L136 101 L148 128 L124 132 L114 118 L99 133 L82 124 Z"
        fill={`url(#${id("shorts")})`}
      />
      <path d="M98 103 L135 103" stroke="#FFA365" strokeWidth="2.4" strokeLinecap="round" />

      {/* Sculpted 3D torso / race singlet */}
      <path
        d="M112 56 L146 58 C153 62 156 76 150 86 L136 106 L98 104 L95 82 C95 68 101 58 112 56 Z"
        fill={`url(#${id("singlet")})`}
      />
      {/* Singlet specular rib & crisp racing diagonal */}
      <path
        d="M116 58 L142 60 L132 104 L106 103 Z"
        fill="#FFFFFF"
        fillOpacity="0.14"
      />
      <path d="M100 84 L148 72" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.9" />
      {/* Race bib plate */}
      <rect x="115" y="79" width="22" height="14" rx="2.5" transform="rotate(-10 115 79)" fill="#FFFFFF" />
      <path d="M120 84H132M121 88H130" stroke="#171B24" strokeWidth="1.8" strokeLinecap="round" />

      {/* Head, hair fade & neck */}
      <path d="M134 49 L144 61 L130 62 L124 52 Z" fill={`url(#${id("skin")})`} />
      <ellipse cx="144" cy="36" rx="14.5" ry="16" transform="rotate(14 144 36)" fill={`url(#${id("skinLight")})`} />
      {/* Sculpted athletic hair */}
      <path
        d="M131 32 C131 19 144 15 155 21 C160 24 161 30 157 32 C151 27 141 28 135 35 Z"
        fill="#14171F"
      />
      {/* Headband / visor accent */}
      <path d="M132 30 C140 26 150 26 157 30" stroke="#FFA365" strokeWidth="2.8" strokeLinecap="round" />
      {/* Determined brow & face sheen */}
      <path d="M150 38 L156 39" stroke="#2B140A" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="140" cy="35" rx="3" ry="6" fill="#FFFFFF" fillOpacity="0.16" />

      {/* Front arm driving forward */}
      <path
        d="M138 66 L160 88 L184 74"
        stroke={`url(#${id("skinLight")})`}
        strokeWidth="13.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M144 68 L159 83" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
      {/* Wristband */}
      <path d="M174 79 L180 76" stroke="#FFA365" strokeWidth="5" strokeLinecap="round" />
      <circle cx="187" cy="72" r="6.2" fill="#9B5E3C" />
    </svg>
  );
}

/**
 * High-detail 3D-shaded leaned MotoGP superbike & tucked rider SVG illustration.
 */
export function BikeRacing3DSvg({ className = "w-full h-full" }: SvgProps) {
  const uid = useId().replace(/:/g, "");
  const id = (name: string) => `bike-${uid}-${name}`;

  return (
    <svg
      viewBox="0 0 260 195"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={id("fairing")} x1="56" y1="62" x2="210" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFC89E" />
          <stop offset="35%" stopColor="#FFA365" />
          <stop offset="78%" stopColor="#D46622" />
          <stop offset="100%" stopColor="#7A340B" />
        </linearGradient>
        <linearGradient id={id("carbon")} x1="40" y1="90" x2="218" y2="145" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B4152" />
          <stop offset="50%" stopColor="#191C24" />
          <stop offset="100%" stopColor="#08090C" />
        </linearGradient>
        <linearGradient id={id("suit")} x1="90" y1="30" x2="188" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#343A4A" />
          <stop offset="55%" stopColor="#171A22" />
          <stop offset="100%" stopColor="#0A0B0F" />
        </linearGradient>
        <linearGradient id={id("helmet")} x1="88" y1="26" x2="132" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="48%" stopColor="#D7DCE6" />
          <stop offset="100%" stopColor="#697387" />
        </linearGradient>
        <linearGradient id={id("visor")} x1="88" y1="38" x2="114" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFA365" />
          <stop offset="45%" stopColor="#263147" />
          <stop offset="100%" stopColor="#07090E" />
        </linearGradient>
        <radialGradient id={id("tire")} cx="50%" cy="42%" r="55%">
          <stop offset="0%" stopColor="#363B47" />
          <stop offset="68%" stopColor="#14171D" />
          <stop offset="100%" stopColor="#050608" />
        </radialGradient>
        <linearGradient id={id("beam")} x1="16" y1="90" x2="72" y2="116" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="48%" stopColor="#FFA365" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#FFA365" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("apexRibbon")} x1="22" y1="158" x2="240" y2="146" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFA365" stopOpacity="0" />
          <stop offset="42%" stopColor="#FFA365" stopOpacity="0.72" />
          <stop offset="78%" stopColor="#FFFFFF" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#FFA365" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Speed streaks */}
      <g strokeLinecap="round">
        <path d="M18 58H62" stroke="#FFA365" strokeWidth="2.2" strokeOpacity="0.48" />
        <path d="M204 62H248" stroke="#FFFFFF" strokeWidth="1.8" strokeOpacity="0.35" />
        <path d="M214 142H250" stroke="#FFA365" strokeWidth="2" strokeOpacity="0.45" />
      </g>

      {/* Ground track ellipse & swept apex light ribbon */}
      <ellipse cx="132" cy="156" rx="102" ry="12" fill="#000000" fillOpacity="0.48" />
      <path d="M22 156 Q128 168 238 148" stroke={`url(#${id("apexRibbon")})`} strokeWidth="2.8" strokeLinecap="round" />

      {/* Headlamp cone */}
      <path d="M62 88 L4 80 L10 112 L68 106 Z" fill={`url(#${id("beam")})`} opacity="0.52" />

      {/* Rear Wheel */}
      <g transform="translate(194, 128)">
        <ellipse cx="0" cy="0" rx="28" ry="28" fill={`url(#${id("tire")})`} stroke="#050608" strokeWidth="1.8" />
        <circle cx="0" cy="0" r="20.5" fill="none" stroke="#FFA365" strokeWidth="2.2" />
        <circle cx="0" cy="0" r="17.5" fill="#1C2029" />
        <g stroke="#CBD5E1" strokeWidth="2.8" strokeLinecap="round">
          <line x1="0" y1="-16" x2="0" y2="16" />
          <line x1="-14" y1="-8" x2="14" y2="8" />
          <line x1="-14" y1="8" x2="14" y2="-8" />
        </g>
        <circle cx="0" cy="0" r="7.5" fill="#64748B" stroke="#111318" strokeWidth="1.6" />
        <circle cx="0" cy="0" r="3.4" fill="#FFA365" />
      </g>

      {/* Front Wheel */}
      <g transform="translate(68, 130)">
        <ellipse cx="0" cy="0" rx="26.5" ry="26.5" fill={`url(#${id("tire")})`} stroke="#050608" strokeWidth="1.8" />
        <circle cx="0" cy="0" r="19.5" fill="none" stroke="#FFA365" strokeWidth="2.2" />
        <circle cx="0" cy="0" r="16.5" fill="#1C2029" />
        <circle cx="0" cy="0" r="11.5" fill="none" stroke="#94A3B8" strokeWidth="2" strokeDasharray="3 2.2" />
        <g stroke="#E2E8F0" strokeWidth="2.6" strokeLinecap="round">
          <line x1="0" y1="-15" x2="0" y2="15" />
          <line x1="-13" y1="-7" x2="13" y2="7" />
          <line x1="-13" y1="7" x2="13" y2="-7" />
        </g>
        <circle cx="0" cy="0" r="4.2" fill="#FFA365" stroke="#111318" strokeWidth="1.4" />
      </g>

      {/* Swingarm & twin angled exhaust */}
      <path d="M142 124 L196 128 L192 135 L138 134 Z" fill="#2A303D" />
      <path d="M150 120 L212 96 L218 106 L156 128 Z" fill="#9AA3B5" stroke="#191D26" strokeWidth="1.4" strokeLinejoin="round" />
      <ellipse cx="215" cy="101" rx="3.2" ry="5.2" transform="rotate(-18 215 101)" fill="#0D0F14" />

      {/* Twin front inverted forks */}
      <path d="M90 78 L66 130" stroke="#E2E8F0" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M95 82 L71 131" stroke="#FFA365" strokeWidth="2.6" strokeLinecap="round" />

      {/* Sculpted carbon belly pan & inner engine chassis */}
      <path d="M88 122 L152 134 L172 114 L156 96 L102 92 Z" fill={`url(#${id("carbon")})`} />

      {/* Sculpted 3D Fairing, Tank & Tail */}
      <path
        d="M64 90 C78 72 104 66 124 72 L156 80 L216 64 L224 74 L174 96 L154 114 L96 116 L76 106 Z"
        fill={`url(#${id("fairing")})`}
      />
      {/* Specular fairing edge highlight */}
      <path
        d="M72 86 C88 73 108 70 124 74 L152 82 L208 69"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      {/* Crisp white number stripe */}
      <path d="M84 94 L126 92 L138 108 L96 110 Z" fill="#FFFFFF" fillOpacity="0.88" />
      <path d="M96 98 L120 97 M98 104 L118 103" stroke="#151821" strokeWidth="2.2" strokeLinecap="round" />

      {/* Aerodynamic tinted windscreen bubble */}
      <path d="M86 73 C94 59 109 56 120 62 L106 76 Z" fill="#7D93B2" fillOpacity="0.72" stroke="#FFFFFF" strokeWidth="1.2" />

      {/* Bright LED nose headlamp */}
      <path d="M64 89 L76 82 L75 94 L64 96 Z" fill="#FFFFFF" />
      <path d="M67 90 L74 87" stroke="#FFA365" strokeWidth="1.8" strokeLinecap="round" />

      {/* Rear tail LED strip */}
      <path d="M214 66 L225 69 L223 74 L212 72 Z" fill="#FF453A" />

      {/* Tucked MotoGP Rider */}
      <g>
        {/* Back hunched racing suit & aero hump */}
        <path
          d="M114 48 C134 36 164 40 182 58 L194 74 L162 84 L132 76 L114 60 Z"
          fill={`url(#${id("suit")})`}
        />
        <path d="M126 48 C144 40 162 44 176 58" stroke="#FFA365" strokeWidth="3.5" strokeLinecap="round" />
        {/* Rider leg tucked against tank + orange knee slider */}
        <path
          d="M164 76 L140 94 L166 114"
          stroke="#191D26"
          strokeWidth="12.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M136 92 L144 98" stroke="#FFA365" strokeWidth="5.5" strokeLinecap="round" />
        {/* Rider arm gripping clip-on handlebar */}
        <path
          d="M130 56 L114 78 L98 78"
          stroke="#232836"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="96" cy="78" r="4.8" fill="#FFA365" />

        {/* Aero full-face racing helmet */}
        <ellipse cx="110" cy="44" rx="17" ry="15" transform="rotate(-12 110 44)" fill={`url(#${id("helmet")})`} />
        {/* Racing helmet accent stripe */}
        <path d="M100 34 C109 30 120 33 125 41" stroke="#FFA365" strokeWidth="3.4" strokeLinecap="round" />
        {/* Dark metallic visor */}
        <path d="M93 43 C97 38 106 37 114 41 C111 49 102 52 94 50 Z" fill={`url(#${id("visor")})`} />
        <path d="M97 42 C101 40 106 40 110 42" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.7" />
      </g>
    </svg>
  );
}

/**
 * Dispatcher for the three core 3D racing disciplines.
 */
export function RacingSport3DSvg({
  discipline,
  className = "w-full h-full",
}: {
  discipline: SportDiscipline;
  className?: string;
}) {
  if (discipline === "sprinting") {
    return <SprintRunner3DSvg className={className} />;
  }
  if (discipline === "bike") {
    return <BikeRacing3DSvg className={className} />;
  }
  return <CarRacing3DSvg className={className} />;
}
