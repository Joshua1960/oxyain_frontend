import React from "react";

interface IconProps {
  className?: string;
}

export function SFHouseIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-5.5a2 2 0 0 1 4 0V21h4a1 1 0 0 0 1-1V9.5" />
    </svg>
  );
}

export function SFGameControllerIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M6.5 7.5h11a4.5 4.5 0 0 1 4.4 5.45l-.95 4.28a2.5 2.5 0 0 1-4.3 1.12l-2.06-2.35H9.41l-2.06 2.35a2.5 2.5 0 0 1-4.3-1.12l-.95-4.28A4.5 4.5 0 0 1 6.5 7.5Z" />
      <path d="M8 11.5v3M6.5 13h3" />
      <circle cx="15.5" cy="12" r="0.85" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="14" r="0.85" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function SFBooksIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="4" y="4" width="4" height="16" rx="1" />
      <rect x="10" y="5.5" width="4" height="14.5" rx="1" />
      <path d="m16 5 4 14.5-3.4.9-4-14.5Z" />
    </svg>
  );
}

export function SFBrainIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M9.5 4.5a3 3 0 0 0-3 3v.3a3.2 3.2 0 0 0-2 5.4A3.3 3.3 0 0 0 7 19.2a3 3 0 0 0 5-1.2V5a2.5 2.5 0 0 0-2.5-.5Z" />
      <path d="M14.5 4.5a3 3 0 0 1 3 3v.3a3.2 3.2 0 0 1 2 5.4A3.3 3.3 0 0 1 17 19.2a3 3 0 0 1-5-1.2V5a2.5 2.5 0 0 1 2.5-.5Z" />
      <path d="M8.5 9.5a2 2 0 0 1 1.5 2M15.5 9.5a2 2 0 0 0-1.5 2M9 14.5h1.5M13.5 14.5H15" />
    </svg>
  );
}

export function SFTrophyIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4.5a1.5 1.5 0 0 0-1.5 1.5v1A3.5 3.5 0 0 0 6.5 12H7" />
      <path d="M17 6h2.5A1.5 1.5 0 0 1 21 7.5v1A3.5 3.5 0 0 1 17.5 12H17" />
      <path d="M12 14v4M8.5 20h7" />
    </svg>
  );
}

export function SFSearchIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  );
}

export function SFFlameIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 2.5c2.2 3.4 6 5.8 6 10.2a6 6 0 1 1-12 0c0-2.5 1.2-4.6 2.8-6.2.4 1.6 1.5 2.5 2.7 2.5-.6-2.4-.2-4.7.5-6.5Z" />
    </svg>
  );
}

export function SFBoltIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M13 2.5 5 13.5h6l-1 8 9-11.5h-6l0-7.5Z" />
    </svg>
  );
}

export function SFSparklesIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z" />
      <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />
      <path d="m5 15 .7 1.8L7.5 17.5l-1.8.7L5 20l-.7-1.8L2.5 17.5l1.8-.7L5 15Z" />
    </svg>
  );
}

export function SFChevronLeftIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m15 6-6 6 6 6" />
    </svg>
  );
}

export function SFSidebarIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="4.5" width="18" height="15" rx="3" />
      <path d="M9 4.5v15" />
      <path d="M5.5 8.5h1M5.5 11.5h1" />
    </svg>
  );
}

export function SFPlayIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M7.5 5.6v12.8c0 .88.97 1.41 1.71.93l9.77-6.4a1.1 1.1 0 0 0 0-1.86L9.21 4.67a1.1 1.1 0 0 0-1.71.93Z" />
    </svg>
  );
}

export function SFPersonIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 19.5a7 7 0 0 1 14 0" />
    </svg>
  );
}

export function SFShieldCheckIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 3 5 6v5.5c0 4.6 3 8.5 7 9.5 4-1 7-4.9 7-9.5V6l-7-3Z" />
      <path d="m9.2 12 2 2 3.8-4" />
    </svg>
  );
}

export function SFUsersIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <circle cx="16.5" cy="9.5" r="2.3" />
      <path d="M15.5 14a4.5 4.5 0 0 1 5 5" />
    </svg>
  );
}

export function SFChartBarIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4 20h16" />
      <rect x="6" y="12" width="3" height="8" rx="1" />
      <rect x="11" y="7" width="3" height="13" rx="1" />
      <rect x="16" y="4" width="3" height="16" rx="1" />
    </svg>
  );
}

export function SFChatBubbleIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7A2.5 2.5 0 0 1 17.5 16H9l-4.5 3.5V16A2.5 2.5 0 0 1 4 13.5v-7Z" />
    </svg>
  );
}

export function SFSunIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

export function SFMoonIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20.2 14.4A8.5 8.5 0 0 1 9.6 3.8a8.5 8.5 0 1 0 10.6 10.6Z" />
    </svg>
  );
}

export function SFXMarkIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function SFInfoCircleIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <circle cx="12" cy="8" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function SFCheckSealIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 2.8 14.6 4.4l3-.3 1.2 2.8 2.6 1.5-.6 3 1 2.9-2.2 2.1.3 3-2.9.9-1.8 2.5-2.9-.8-2.9.8-1.8-2.5-2.9-.9.3-3-2.2-2.1 1-2.9-.6-3L5.2 6.9l1.2-2.8 3 .3L12 2.8Z" />
      <path d="m9 12.3 2.1 2.1 4-4.2" />
    </svg>
  );
}

export function SFClockIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

export function SFStarIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="m12 2.8 2.75 5.58 6.16.9-4.46 4.35 1.05 6.13L12 16.86l-5.5 2.9 1.05-6.13L3.09 9.28l6.16-.9L12 2.8Z" />
    </svg>
  );
}

export function SFPauseIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <rect x="6" y="4.5" width="4.2" height="15" rx="1.4" />
      <rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4" />
    </svg>
  );
}

export function SFSpeakerWaveIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M11 5 6.5 9H3.5v6h3L11 19V5Z" />
      <path d="M15.5 8.8a4.8 4.8 0 0 1 0 6.4" />
      <path d="M18.3 6a8.8 8.8 0 0 1 0 12" />
    </svg>
  );
}

export function SFSpeakerSlashIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M11 5 6.5 9H3.5v6h3L11 19V5Z" />
      <path d="m16 9 5 6M21 9l-5 6" />
    </svg>
  );
}

export function SFArrowCounterClockwiseIcon({
  className = "w-5 h-5",
}: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3.5 9.5A8.5 8.5 0 1 1 5.6 17" />
      <path d="M3.5 4.5v5h5" />
    </svg>
  );
}

export function SFBackwardEndIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <rect x="4.5" y="5.5" width="2.4" height="13" rx="1" />
      <path d="M19.5 6.2c0-.9-1-1.4-1.7-.9l-9.2 5.8a1.1 1.1 0 0 0 0 1.8l9.2 5.8c.7.5 1.7 0 1.7-.9V6.2Z" />
    </svg>
  );
}

export function SFForwardEndIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <rect x="17.1" y="5.5" width="2.4" height="13" rx="1" />
      <path d="M4.5 6.2c0-.9 1-1.4 1.7-.9l9.2 5.8a1.1 1.1 0 0 1 0 1.8l-9.2 5.8c-.7.5-1.7 0-1.7-.9V6.2Z" />
    </svg>
  );
}

export function SFChevronDownIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function SFChevronUpIcon({ className = "w-4 h-4" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m18 15-6-6-6 6" />
    </svg>
  );
}

export function SFCopyIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="8" y="8" width="12" height="12" rx="2.5" />
      <path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8" />
    </svg>
  );
}

export function SFLinkIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />
    </svg>
  );
}

export function SFCrownIcon({ className = "w-5 h-5" }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z" />
    </svg>
  );
}