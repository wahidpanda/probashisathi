"use client";

import { motion } from "framer-motion";
import { Activity, PieChart, ShieldAlert } from "lucide-react";
import { STATUS_META } from "@/components/ui";

export type NgoMetrics = {
  workers: number;
  open_complaints: number;
  open_violations: number;
  critical_violations: number;
  chat_messages_7d: number;
  complaints_by_status: Record<string, number>;
  complaints_pending: number;
  complaints_approved: number;
  complaints_resolved: number;
  complaints_open_red: number;
  violations_resolved: number;
};

const ORDER = ["draft", "pending_review", "approved", "submitted"];

function Donut({ entries, total, isBn }: { entries: [string, number][]; total: number; isBn: boolean }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" strokeWidth="14" className="stroke-slate-100 dark:stroke-white/5" />
        {entries.map(([status, count]) => {
          const len = total ? (count / total) * c : 0;
          const el = (
            <motion.circle
              key={status}
              cx="64"
              cy="64"
              r={r}
              fill="none"
              strokeWidth="14"
              strokeLinecap="butt"
              stroke={STATUS_META[status]?.dot ?? "#94a3b8"}
              strokeDasharray={`${len} ${c - len}`}
              initial={{ strokeDashoffset: c }}
              animate={{ strokeDashoffset: -offset }}
              transition={{ duration: 0.9, ease: "easeOut" }}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">{total}</span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{isBn ? "মোট অভিযোগ" : "Complaints"}</span>
      </div>
    </div>
  );
}

export function NgoAnalytics({ metrics, isBn }: { metrics: NgoMetrics; isBn: boolean }) {
  const by = metrics.complaints_by_status || {};
  const entries = ORDER.map((s) => [s, by[s] ?? 0] as [string, number]).filter(([, v]) => v > 0);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  const max = Math.max(1, ...ORDER.map((s) => by[s] ?? 0));
  const vTotal = metrics.open_violations + metrics.violations_resolved;
  const vPct = vTotal ? Math.round((metrics.violations_resolved / vTotal) * 100) : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="card p-5">
        <p className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          <PieChart className="h-4 w-4 text-emerald-600" /> {isBn ? "অভিযোগের অবস্থা" : "Complaint status"}
        </p>
        <div className="mt-4 flex items-center gap-5">
          <Donut entries={entries} total={total} isBn={isBn} />
          <ul className="space-y-2 text-xs">
            {ORDER.map((s) => (
              <li key={s} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_META[s].dot }} />
                <span className="text-slate-600 dark:text-slate-300">{isBn ? STATUS_META[s].bn : STATUS_META[s].en}</span>
                <span className="ml-auto pl-3 font-bold tabular-nums text-slate-900 dark:text-white">{by[s] ?? 0}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card p-5">
        <p className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          <Activity className="h-4 w-4 text-sky-600" /> {isBn ? "কাজের পাইপলাইন" : "Case pipeline"}
        </p>
        <ul className="mt-5 space-y-3.5">
          {ORDER.map((s, i) => {
            const v = by[s] ?? 0;
            return (
              <li key={s}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-medium text-slate-600 dark:text-slate-300">{isBn ? STATUS_META[s].bn : STATUS_META[s].en}</span>
                  <span className="font-bold tabular-nums">{v}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: STATUS_META[s].dot }}
                    initial={{ width: 0 }}
                    animate={{ width: `${(v / max) * 100}%` }}
                    transition={{ duration: 0.7, delay: i * 0.1, ease: "easeOut" }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="card p-5">
        <p className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          <ShieldAlert className="h-4 w-4 text-rose-600" /> {isBn ? "লঙ্ঘন সমাধান" : "Violations resolved"}
        </p>
        <div className="mt-4 flex items-end gap-2">
          <span className="text-4xl font-extrabold tabular-nums text-slate-900 dark:text-white">{vPct}%</span>
          <span className="mb-1.5 text-xs text-slate-500">
            {metrics.violations_resolved}/{vTotal} {isBn ? "সমাধান" : "resolved"}
          </span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-rose-100 dark:bg-rose-500/10">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
            initial={{ width: 0 }}
            animate={{ width: `${vPct}%` }}
            transition={{ duration: 0.9, ease: "easeOut" }}
          />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-rose-50 p-2.5 dark:bg-rose-500/10">
            <p className="text-xl font-extrabold tabular-nums text-rose-700 dark:text-rose-300">{metrics.open_violations}</p>
            <p className="text-[10px] font-semibold text-rose-700/80 dark:text-rose-300/80">{isBn ? "খোলা" : "Open"}</p>
          </div>
          <div className="rounded-xl bg-red-50 p-2.5 dark:bg-red-500/10">
            <p className="text-xl font-extrabold tabular-nums text-red-700 dark:text-red-300">{metrics.critical_violations}</p>
            <p className="text-[10px] font-semibold text-red-700/80 dark:text-red-300/80">{isBn ? "জরুরি" : "Critical"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
