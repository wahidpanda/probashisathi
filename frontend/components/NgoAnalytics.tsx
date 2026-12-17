"use client";

type Metrics = {
  complaints_pending: number;
  complaints_approved: number;
  complaints_resolved: number;
  complaints_open_red: number;
  violations_resolved: number;
  open_violations: number;
  complaints_by_status: Record<string, number>;
};

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-amber-400",
  pending_review: "bg-red-500",
  approved: "bg-orange-500",
  submitted: "bg-emerald-500",
};

export function NgoAnalytics({ metrics, isBn }: { metrics: Metrics; isBn: boolean }) {
  const entries = Object.entries(metrics.complaints_by_status || {});
  const max = Math.max(1, ...entries.map(([, v]) => v));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        <StatPill
          label={isBn ? "খোলা (লাল)" : "Open"}
          value={metrics.complaints_open_red}
          className="border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
        />
        <StatPill
          label={isBn ? "পেন্ডিং" : "Pending"}
          value={metrics.complaints_pending}
          className="border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40"
        />
        <StatPill
          label={isBn ? "সমাধান" : "Resolved"}
          value={metrics.complaints_resolved}
          className="border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40"
        />
        <StatPill
          label={isBn ? "লঙ্ঘন খোলা" : "Violations"}
          value={metrics.open_violations}
          className="border-rose-200 bg-rose-50 text-rose-900"
        />
        <StatPill
          label={isBn ? "লঙ্ঘন সমাধান" : "V. fixed"}
          value={metrics.violations_resolved}
          className="border-teal-200 bg-teal-50 text-teal-900"
        />
      </div>
      {entries.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-slate-900/80">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {isBn ? "অভিযোগ স্ট্যাটাস" : "Complaints by status"}
          </p>
          <ul className="mt-3 space-y-2">
            {entries.map(([status, count]) => (
              <li key={status} className="flex items-center gap-2 text-sm">
                <span className="w-24 shrink-0 capitalize text-slate-600 dark:text-slate-300">
                  {status.replace(/_/g, " ")}
                </span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${STATUS_COLORS[status] || "bg-slate-400"}`}
                    style={{ width: `${(count / max) * 100}%` }}
                  />
                </div>
                <span className="w-6 text-right font-mono text-xs">{count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function StatPill({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <div className={`rounded-xl border px-2 py-2 text-center ${className}`}>
      <p className="text-xl font-bold tabular-nums">{value}</p>
      <p className="text-[10px] font-medium leading-tight">{label}</p>
    </div>
  );
}