"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { triggerHaptic } from "@/lib/pwa/haptics";
import { isNavHrefActive } from "@/lib/navigation";
import {
  SFBoltIcon,
  SFBooksIcon,
  SFBrainIcon,
  SFHouseIcon,
  SFPersonIcon,
} from "@/components/icons/SFSymbols";

const TAB_ITEMS = [
  { href: "/dashboard", label: "Home", Icon: SFHouseIcon },
  { href: "/play", label: "3D Race", Icon: SFBoltIcon },
  { href: "/games/logic-memory", label: "Logic", Icon: SFBrainIcon },
  { href: "/games/subject", label: "Subjects", Icon: SFBooksIcon },
  { href: "/profile", label: "Profile", Icon: SFPersonIcon },
];

export function IOSTabBar({ hideAt = "lg" }: { hideAt?: "md" | "lg" }) {
  const pathname = usePathname();
  const hideClass = hideAt === "md" ? "md:hidden" : "lg:hidden";

  return (
    <nav
      aria-label="Primary Bottom Navigation"
      className={`${hideClass} fixed inset-x-0 bottom-0 z-40 pointer-events-none pl-[max(8vw,env(safe-area-inset-left))] pr-[max(8vw,env(safe-area-inset-right))] pb-[calc(10px+env(safe-area-inset-bottom))]`}
    >
      <div className="pointer-events-auto mx-auto max-w-[440px] md:max-w-[540px] ios-tab-bar rounded-[26px] px-1.5 py-1.5 flex items-center justify-around gap-0.5">
        {TAB_ITEMS.map(({ href, label, Icon }) => {
          const isActive = isNavHrefActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => triggerHaptic("light")}
              aria-current={isActive ? "page" : undefined}
              className={`min-h-[44px] flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 rounded-[20px] px-1 py-1 transition-all duration-200 ios-spring active:scale-95 ${
                isActive
                  ? "bg-[var(--ios-tab-active-bg)] text-[var(--ios-tab-active-fg)]"
                  : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
            >
              <Icon aria-hidden="true" className="w-[21px] h-[21px] shrink-0" />
              <span className="text-[11px] font-medium tracking-[-0.01em] leading-none truncate max-w-full">
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
