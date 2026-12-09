import { OxyainLogo } from "@/components/brand/OxyainLogo";

export default function GlobalLoading() {
  return (
    <div
      role="status"
      aria-label="Loading Oxyain"
      className="min-h-screen flex flex-col items-center justify-center bg-[var(--ios-bg)] text-[var(--ios-label)] px-6 select-none relative overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[220px] w-[220px] xs:h-[320px] xs:w-[320px] rounded-full blur-3xl opacity-75"
        style={{
          background:
            "radial-gradient(circle, rgba(10, 132, 255, 0.15) 0%, rgba(10, 132, 255, 0.02) 55%, transparent 72%)",
        }}
      />
      <div className="relative z-10 flex flex-col items-center gap-6">
        <OxyainLogo
          className="font-extrabold tracking-[0.02em] text-[26px] xxs:text-[32px] xs:text-[36px] sm:text-[44px] text-[var(--ios-label)]"
          markClassName="h-[1.68em] w-[1.3em] -mx-[0.15em]"
        />
        <div
          aria-hidden="true"
          className="relative h-[2px] w-28 overflow-hidden rounded-full bg-[var(--ios-separator)]"
        >
          <span className="oxyain-splash-progress absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-[var(--ios-accent)] to-transparent" />
        </div>
      </div>
    </div>
  );
}
