"use client";

import { api } from "@/lib/api";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useLocale } from "@/components/LocaleProvider";

export default function NgoPage() {
  const { t, locale } = useLocale();
  const [cases, setCases] = useState<{ worker_id: string; destination?: string; severity: string; open_violations: number }[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function login() {
    const res = await api<{ access_token: string }>("/auth/ngo/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem("access_token", res.access_token);
    load();
  }

  async function load() {
    setCases(await api("/ngo/cases"));
  }

  useEffect(() => {
    load().catch(() => setCases([]));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-emerald-950">{t.ngoDashboard}</h1>
      <motion.div
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <input className="rounded-xl border border-slate-200 p-3 text-sm" placeholder={locale === "bn" ? "এনজিও ইমেইল" : "NGO email"} value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="rounded-xl border border-slate-200 p-3 text-sm" type="password" placeholder={locale === "bn" ? "পাসওয়ার্ড" : "Password"} value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="button" className="rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white" onClick={login}>
          {locale === "bn" ? "এনজিও লগইন" : "NGO login"}
        </button>
      </motion.div>
      <ul className="space-y-3">
        {cases.map((c, i) => (
          <motion.li
            key={c.worker_id}
            className="rounded-2xl border border-emerald-100 bg-white p-4 text-sm shadow-md"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <span className="font-medium text-emerald-900">{c.worker_id}</span>
            <span className="text-slate-600"> · {c.destination || "—"} · {c.severity}</span>
            <span className="mt-1 block text-xs text-slate-500">
              {locale === "bn" ? "খোলা লঙ্ঘন" : "Open violations"}: {c.open_violations}
            </span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}