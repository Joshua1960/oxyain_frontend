"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
      className={`${hideClass} fixed inset-x-0 bottom-0 z-40 ios-tab-bar pb-safe`}
    >
      <div className="flex items-center justify-around px-1 xs:px-2 pt-1.5">
        {TAB_ITEMS.map(({ href, label, Icon }) => {
          const isActive =
            pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`min-h-[48px] flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 transition-all duration-200 ios-spring active:scale-95 ${
                isActive
                  ? "text-[var(--ios-accent)]"
                  : "text-[var(--ios-label-secondary)] hover:text-[var(--ios-label)]"
              }`}
            >
              <Icon className="w-[20px] h-[20px] xs:w-[22px] xs:h-[22px] shrink-0" />
              <span className="text-[10px] font-semibold tracking-tight leading-none truncate max-w-full">
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
