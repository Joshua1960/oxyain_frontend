import { DashboardShell } from "@/components/dashboard/DashboardShell";

export default function GameDetailLoading() {
  return (
    <DashboardShell>
      <div className="space-y-6 animate-pulse">
        <div className="h-9 w-36 rounded-full bg-[var(--ios-elevated)]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 aspect-[3/4] max-w-[240px] rounded-[18px] bg-[var(--ios-elevated)]" />
          <div className="lg:col-span-8 space-y-3">
            <div className="h-8 w-3/4 rounded-xl bg-[var(--ios-elevated)]" />
            <div className="h-20 w-full rounded-xl bg-[var(--ios-elevated)]" />
          </div>
        </div>
        <div className="h-64 rounded-[24px] bg-[var(--ios-elevated)]" />
      </div>
    </DashboardShell>
  );
}
