"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  SFBooksIcon,
  SFChartBarIcon,
  SFGameControllerIcon,
  SFHouseIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

const TAB_ITEMS = [
  { href: "/", label: "Home", Icon: SFHouseIcon },
  { href: "/dashboard", label: "Hub", Icon: SFChartBarIcon },
  { href: "/games", label: "Games", Icon: SFGameControllerIcon },
  { href: "/subjects", label: "Subjects", Icon: SFBooksIcon },
  { href: "/challenges", label: "Arena", Icon: SFTrophyIcon },
];

export function IOSTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary iOS Tab Bar"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 ios-tab-bar pb-safe"
    >
      <div className="flex items-center justify-around px-0.5 xs:px-1 pt-1.5">
        {TAB_ITEMS.map(({ href, label, Icon }) => {
          const isActive =
            href === "/"
              ? pathname === "/"
              : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`min-h-[46px] flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 xs:px-1 py-1 transition-all active:scale-95 ${
                isActive
                  ? "text-[var(--ios-accent)]"
                  : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
            >
              <Icon className="w-[19px] h-[19px] xs:w-[21px] xs:h-[21px] shrink-0" />
              <span className="text-[9px] xs:text-[10px] font-semibold tracking-tight leading-none truncate max-w-full">
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
