"use client";

import { motion } from "framer-motion";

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
  draft: "#f59e0b",
  pending_review: "#ef4444",
  approved: "#f97316",
  submitted: "#10b981",
};

export function NgoAnalytics({ metrics, isBn }: { metrics: Metrics; isBn: boolean }) {
  const entries = Object.entries(metrics.complaints_by_status || {}).filter(([, v]) => v > 0);
  const total = entries.reduce((s, [, v]) => s + v, 0) || 1;
  let acc = 0;
  const gradientParts = entries.map(([status, count]) => {
    const start = (acc / total) * 100;
    acc += count;
    const end = (acc / total) * 100;
    const color = STATUS_COLORS[status] || "#94a3b8";
    return `${color} ${start}% ${end}%`;
  });
  const donutStyle =
    entries.length > 0
      ? { background: `conic-gradient(${gradientParts.join(", ")})` }
      : { background: "conic-gradient(#e2e8f0 0% 100%)" };

  const max = Math.max(1, ...entries.map(([, v]) => v));

  return (
    <div className="grid gap-4 lg:grid-cols-[auto_1fr] lg:items-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-slate-900/80"
      >
        <div className="relative h-28 w-28 shrink-0 rounded-full p-2" style={donutStyle}>
          <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white text-center dark:bg-slate-950">
            <span className="text-2xl font-bold tabular-nums text-emerald-800 dark:text-emerald-200">{total}</span>
            <span className="text-[9px] font-medium uppercase text-slate-500">{isBn ? "মোট" : "Total"}</span>
          </div>
        </div>
        <ul className="space-y-1 text-xs">
          {entries.map(([status, count]) => (
            <li key={status} className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: STATUS_COLORS[status] || "#94a3b8" }}
              />
              <span className="capitalize text-slate-600 dark:text-slate-300">{status.replace(/_/g, " ")}</span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">{count}</span>
            </li>
          ))}
        </ul>
      </motion.div>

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
            label={isBn ? "অনুমোদিত" : "Approved"}
            value={metrics.complaints_approved}
            className="border-orange-200 bg-orange-50 text-orange-900 dark:border-orange-900 dark:bg-orange-950/40"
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
        </div>
        {entries.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-slate-900/80">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {isBn ? "স্ট্যাটাস বার" : "Status bars"}
            </p>
            <ul className="mt-3 space-y-2">
              {entries.map(([status, count]) => (
                <li key={status} className="flex items-center gap-2 text-sm">
                  <span className="w-24 shrink-0 capitalize text-slate-600 dark:text-slate-300">
                    {status.replace(/_/g, " ")}
                  </span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: STATUS_COLORS[status] || "#94a3b8" }}
                      initial={{ width: 0 }}
                      animate={{ width: `${(count / max) * 100}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                    />
                  </div>
                  <span className="w-6 text-right font-mono text-xs">{count}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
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