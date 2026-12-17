"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarDays, LogIn, Plus, TrendingDown, Wallet } from "lucide-react";
import { api, getToken } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";
import { EmptyState, PageHeader, Spinner } from "@/components/ui";

type Row = { period: string; expected: number; received: number };

export default function WagePage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [authed, setAuthed] = useState(true);
  const [period, setPeriod] = useState("");
  const [expected, setExpected] = useState("");
  const [received, setReceived] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken()) {
      setAuthed(false);
      setLoading(false);
      return;
    }
    api<Row[]>("/cases/wage")
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  async function add() {
    if (!period || !expected || !received) return;
    setSaving(true);
    setError("");
    try {
      await api(`/cases/wage?period=${encodeURIComponent(period)}&expected=${expected}&received=${received}`, { method: "POST" });
      setRows(await api("/cases/wage"));
      setPeriod("");
      setExpected("");
      setReceived("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  const totalExpected = rows.reduce((s, r) => s + Number(r.expected || 0), 0);
  const totalReceived = rows.reduce((s, r) => s + Number(r.received || 0), 0);
  const owed = Math.max(0, totalExpected - totalReceived);
  const fmt = (n: number) => n.toLocaleString(isBn ? "bn-BD" : "en-US");

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Wallet}
        tone="amber"
        title={isBn ? "মজুরি হিসাব" : "Wage tracker"}
        subtitle={isBn ? "প্রতি মাসে কত পাওয়ার কথা, কত পেলেন — বকেয়া প্রমাণ হিসেবে কাজে লাগবে" : "Expected vs received each month — your proof of unpaid wages"}
      />

      {!authed ? (
        <Link href="/login" className="btn-primary">
          <LogIn className="h-4 w-4" /> {isBn ? "লগইন করুন" : "Log in"}
        </Link>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            {[
              [isBn ? "প্রত্যাশিত" : "Expected", totalExpected, "text-slate-900 dark:text-white"],
              [isBn ? "পেয়েছেন" : "Received", totalReceived, "text-emerald-700 dark:text-emerald-400"],
              [isBn ? "বকেয়া" : "Owed", owed, owed > 0 ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-white"],
            ].map(([l, v, cls]) => (
              <div key={l as string} className="card p-4">
                <p className="text-xs font-medium text-slate-500">{l as string}</p>
                <p className={`mt-1 text-xl font-extrabold tabular-nums md:text-2xl ${cls}`}>{fmt(v as number)}</p>
              </div>
            ))}
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
            <section className="card space-y-3 p-5">
              <p className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <Plus className="h-4 w-4 text-amber-600" /> {isBn ? "নতুন মাস যোগ করুন" : "Add a month"}
              </p>
              <div>
                <label className="label">{isBn ? "মাস" : "Month"}</label>
                <input className="input" type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">{isBn ? "প্রত্যাশিত" : "Expected"}</label>
                  <input className="input" inputMode="numeric" value={expected} onChange={(e) => setExpected(e.target.value.replace(/[^\d.]/g, ""))} />
                </div>
                <div>
                  <label className="label">{isBn ? "পেয়েছেন" : "Received"}</label>
                  <input className="input" inputMode="numeric" value={received} onChange={(e) => setReceived(e.target.value.replace(/[^\d.]/g, ""))} />
                </div>
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button type="button" className="btn-primary w-full" onClick={add} disabled={saving || !period || !expected || !received}>
                {saving ? <Spinner /> : <Plus className="h-4 w-4" />} {isBn ? "সংরক্ষণ" : "Save"}
              </button>
            </section>

            <section className="space-y-2">
              {loading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-16" />)}
              {!loading && rows.length === 0 && <EmptyState icon={CalendarDays} title={isBn ? "এখনো কোনো হিসাব নেই" : "No entries yet"} />}
              {rows.map((r, i) => {
                const gap = Number(r.expected) - Number(r.received);
                const pct = r.expected ? Math.min(100, (Number(r.received) / Number(r.expected)) * 100) : 0;
                return (
                  <motion.div key={i} className="card p-4" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                        <CalendarDays className="h-4 w-4 text-slate-400" /> {r.period}
                      </span>
                      {gap > 0 ? (
                        <span className="chip bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300">
                          <TrendingDown className="h-3 w-3" /> {fmt(gap)}
                        </span>
                      ) : (
                        <span className="chip bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">{isBn ? "পরিশোধিত" : "Paid"}</span>
                      )}
                    </div>
                    <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
                      <div className={`h-full rounded-full ${gap > 0 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">
                      {fmt(Number(r.received))} / {fmt(Number(r.expected))}
                    </p>
                  </motion.div>
                );
              })}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
