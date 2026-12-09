import Link from "next/link";
import { OxyainLogo } from "@/components/brand/OxyainLogo";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[var(--ios-bg)] text-[var(--ios-label)] flex items-center justify-center p-6 text-center">
      <div className="max-w-md rounded-[26px] ios-glass p-7 space-y-4">
        <div className="flex justify-center pb-1">
          <OxyainLogo className="text-[20px] font-extrabold tracking-[0.02em] text-[var(--ios-label)]" />
        </div>
        <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ios-accent)]">
          404 · Route Not Found
        </p>
        <h1 className="font-display text-[28px] font-bold tracking-tight">
          Lost in the Arena
        </h1>
        <p className="text-[15px] text-[var(--ios-label-secondary)]">
          That learning quest or route doesn&apos;t exist. Return safely to the
          landing showcase or jump into the dashboard.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2 justify-center">
          <Link
            href="/"
            className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-elevated-secondary)] px-6 py-2.5 text-[14px] font-semibold"
          >
            Back Home
          </Link>
          <Link
            href="/dashboard"
            className="ios-touch inline-flex items-center justify-center rounded-full bg-[var(--ios-accent)] text-white px-6 py-2.5 text-[14px] font-semibold"
          >
            Open Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
