"use client";

import { api, getToken } from "@/lib/api";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useLocale } from "@/components/LocaleProvider";
import { NgoAnalytics } from "@/components/NgoAnalytics";

type Metrics = {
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

type WorkerCase = {
  worker_id: string;
  public_uid: string | null;
  display_name: string | null;
  email_masked: string | null;
  destination?: string;
  severity: string;
  open_violations: number;
  open_complaints: number;
  uploads: number;
  telegram_linked: boolean;
};

type ComplaintCard = {
  id: string;
  worker_id: string;
  public_uid: string | null;
  display_name: string | null;
  status: string;
  preview: string;
  ngo_notes: string | null;
  created_at: string;
};

type CaseDetail = {
  worker: {
    id: string;
    public_uid: string | null;
    display_name: string | null;
    destination?: string;
  };
  complaints: { id: string; status: string; draft_md: string | null; ngo_notes: string | null }[];
  violations: { id: string; rule_id: string; severity: string; status: string }[];
  recent_chat: { role: string; content: string; channel: string; at: string }[];
};

export default function NgoPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<"workers" | "complaints">("complaints");
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [cases, setCases] = useState<WorkerCase[]>([]);
  const [complaints, setComplaints] = useState<ComplaintCard[]>([]);
  const [detail, setDetail] = useState<CaseDetail | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [detailLoading, setDetailLoading] = useState(false);
  const [acting, setActing] = useState(false);

  const loadAll = useCallback(async () => {
    const [dash, caseRows, complaintRows] = await Promise.all([
      api<{ metrics: Metrics }>("/ngo/dashboard"),
      api<WorkerCase[]>("/ngo/cases"),
      api<ComplaintCard[]>("/ngo/complaints"),
    ]);
    setMetrics(dash.metrics);
    setCases(caseRows);
    setComplaints(complaintRows);
    setAuthed(true);
  }, []);

  useEffect(() => {
    if (getToken()) {
      loadAll().catch(() => setAuthed(false));
    }
  }, [loadAll]);

  async function login() {
    setError("");
    try {
      const res = await api<{ access_token: string }>("/auth/ngo/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem("access_token", res.access_token);
      await loadAll();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function openWorker(workerId: string) {
    setDetailLoading(true);
    setDetail(null);
    try {
      setDetail(await api(`/ngo/cases/${workerId}`));
      setNote("");
    } finally {
      setDetailLoading(false);
    }
  }

  async function actOnComplaint(id: string, approve: boolean, submit: boolean) {
    setActing(true);
    try {
      await api(`/ngo/complaints/${id}/review`, {
        method: "POST",
        body: JSON.stringify({ approve, submit, note: note || null }),
      });
      await loadAll();
      if (detail) {
        const w = detail.worker.id;
        setDetail(await api(`/ngo/cases/${w}`));
      }
      setNote("");
    } finally {
      setActing(false);
    }
  }

  if (!authed) {
    return (
      <div className="mx-auto max-w-md space-y-6">
        <h1 className="text-2xl font-bold text-emerald-950">{isBn ? "এনজিও পোর্টাল" : "NGO portal"}</h1>
        <p className="text-sm text-slate-600">
          {isBn ? "আপনার নিবন্ধিত কর্মী, অভিযোগ ও কার্যক্রম এখানে দেখুন।" : "Workers, complaints, and actions for your NGO."}
        </p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="space-y-3 rounded-2xl border bg-white p-4 shadow-lg dark:border-white/10 dark:bg-slate-900/80">
          <input
            className="w-full rounded-xl border p-3 text-sm dark:border-white/10 dark:bg-slate-950"
            placeholder={isBn ? "এনজিও ইমেইল" : "NGO email"}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="w-full rounded-xl border p-3 text-sm dark:border-white/10 dark:bg-slate-950"
            type="password"
            placeholder={isBn ? "পাসওয়ার্ড" : "Password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="button" className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white" onClick={login}>
            {isBn ? "লগইন" : "Log in"}
          </button>
        </div>
        <Link href="/ngo/register" className="block text-center text-sm text-emerald-700 underline">
          {isBn ? "নতুন এনজিও নিবন্ধন" : "Register new NGO"}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-emerald-950 dark:text-emerald-100">
            {isBn ? "এনজিও ড্যাশবোর্ড" : "NGO dashboard"}
          </h1>
          <p className="text-sm text-slate-500">
            {isBn ? "ইউজার-ভিত্তিক কেস, অভিযোগ কার্ড, অ্যানালিটিক্স" : "Per-user cases, complaint cards, analytics"}
          </p>
        </div>
        <button
          type="button"
          className="text-sm text-slate-600 underline"
          onClick={() => {
            localStorage.removeItem("access_token");
            setAuthed(false);
          }}
        >
          {isBn ? "লগআউট" : "Log out"}
        </button>
      </header>

      {metrics && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-wrap gap-3"
          >
            <MiniStat label={isBn ? "কর্মী" : "Workers"} value={metrics.workers} />
            <MiniStat label={isBn ? "চ্যাট ৭দিন" : "Chat 7d"} value={metrics.chat_messages_7d} />
            <MiniStat label={isBn ? "জরুরি" : "Critical"} value={metrics.critical_violations} />
          </motion.div>
          <NgoAnalytics metrics={metrics} isBn={isBn} />
        </motion.div>
      )}

      <div className="flex gap-2 border-b border-slate-200 dark:border-white/10">
        <button
          type="button"
          onClick={() => setTab("complaints")}
          className={`px-4 py-2 text-sm font-medium ${tab === "complaints" ? "border-b-2 border-emerald-600 text-emerald-800" : "text-slate-500"}`}
        >
          {isBn ? "অভিযোগ কার্ড" : "Complaint cards"}
        </button>
        <button
          type="button"
          onClick={() => setTab("workers")}
          className={`px-4 py-2 text-sm font-medium ${tab === "workers" ? "border-b-2 border-emerald-600 text-emerald-800" : "text-slate-500"}`}
        >
          {isBn ? "কর্মী তালিকা" : "Workers"}
        </button>
      </div>

      <div className={`grid gap-6 ${detail || detailLoading ? "lg:grid-cols-12" : "lg:grid-cols-1"}`}>
        <div className={`space-y-3 ${detail || detailLoading ? "lg:col-span-4" : ""}`}>
          {tab === "complaints" &&
            complaints.map((c, i) => (
              <motion.article
                key={c.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 shadow-md dark:border-white/10 dark:bg-slate-900/80"
                onClick={() => openWorker(c.worker_id)}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold text-emerald-800">{c.public_uid || "—"}</span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">{c.display_name || c.public_uid}</p>
                <p className="mt-2 line-clamp-3 text-sm text-slate-700 dark:text-slate-200">{c.preview || "—"}</p>
                <p className="mt-2 text-[10px] text-slate-400">{new Date(c.created_at).toLocaleString()}</p>
              </motion.article>
            ))}

          {tab === "workers" &&
            cases.map((c, i) => (
              <motion.button
                key={c.worker_id}
                type="button"
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className="w-full rounded-2xl border border-emerald-100 bg-white p-4 text-left text-sm shadow-md dark:border-emerald-900 dark:bg-slate-900/80"
                onClick={() => openWorker(c.worker_id)}
              >
                <span className="font-mono font-medium text-emerald-900">{c.public_uid}</span>
                <span className="text-slate-600"> · {c.display_name || c.email_masked}</span>
                <span className="mt-1 block text-xs text-slate-500">
                  {c.destination || "—"} · {c.severity} · {isBn ? "অভিযোগ" : "complaints"}: {c.open_complaints} ·{" "}
                  {isBn ? "ফাইল" : "files"}: {c.uploads}
                </span>
              </motion.button>
            ))}
        </div>

        {(detail || detailLoading) && (
          <aside className="min-h-[420px] rounded-2xl border border-emerald-200/80 bg-gradient-to-b from-emerald-50/80 to-white p-5 shadow-lg dark:border-emerald-900/50 dark:from-emerald-950/30 dark:to-slate-950 lg:col-span-8">
            {detailLoading && (
              <p className="animate-pulse text-sm text-slate-500">{isBn ? "লোড হচ্ছে…" : "Loading case…"}</p>
            )}
            {detail && !detailLoading && (
              <div className="space-y-5">
                <h2 className="text-lg font-bold text-emerald-900 dark:text-emerald-100">
                  {detail.worker.public_uid} · {detail.worker.display_name || "—"}
                </h2>
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {isBn ? "সাম্প্রতিক চ্যাট" : "Recent chat"}
                  </h3>
                  <ul className="mt-3 max-h-[min(50vh,420px)] space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-white/10 dark:bg-slate-900">
                    {detail.recent_chat.length === 0 && (
                      <li className="text-xs text-slate-400">{isBn ? "কোনো চ্যাট নেই" : "No messages yet"}</li>
                    )}
                    {detail.recent_chat.map((m, idx) => (
                      <li key={idx} className={m.role === "user" ? "text-right" : "text-left"}>
                        <span
                          className={`inline-block max-w-[90%] rounded-lg px-3 py-2 ${
                            m.role === "user"
                              ? "bg-emerald-100 text-emerald-950 dark:bg-emerald-900/60"
                              : "bg-slate-100 dark:bg-slate-800"
                          }`}
                        >
                          {m.content}
                        </span>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {m.channel} · {new Date(m.at).toLocaleString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {isBn ? "অভিযোগ ও অ্যাকশন" : "Complaints & actions"}
                  </h3>
                  {detail.complaints.map((c) => (
                    <div
                      key={c.id}
                      className={`mt-3 rounded-xl border p-4 ${
                        c.status === "submitted"
                          ? "border-emerald-300 bg-emerald-50/50 dark:border-emerald-800"
                          : "border-red-200 bg-red-50/20 dark:border-red-900/40"
                      }`}
                    >
                      <StatusBadge status={c.status} />
                      <p className="mt-3 max-h-48 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed">
                        {c.draft_md}
                      </p>
                      <textarea
                        className="mt-3 w-full rounded-lg border p-2 text-sm dark:border-white/10 dark:bg-slate-950"
                        rows={3}
                        placeholder={isBn ? "এনজিও নোট / অ্যাকশন" : "NGO note"}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={acting}
                          className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                          onClick={() => actOnComplaint(c.id, true, false)}
                        >
                          {isBn ? "অনুমোদন" : "Approve"}
                        </button>
                        <button
                          type="button"
                          disabled={acting}
                          className="rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                          onClick={() => actOnComplaint(c.id, false, true)}
                        >
                          {isBn ? "জমা দিন" : "Submit"}
                        </button>
                      </div>
                    </div>
                  ))}
                </section>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 dark:border-white/10 dark:bg-slate-900/80">
      <p className="text-xl font-bold tabular-nums text-emerald-800">{value}</p>
      <p className="text-[10px] text-slate-500">{label}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    draft: "bg-slate-200 text-slate-800",
    pending_review: "bg-red-100 text-red-800",
    approved: "bg-orange-100 text-orange-900",
    submitted: "bg-emerald-100 text-emerald-900",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase ${colors[status] || "bg-slate-100"}`}>
      {status.replace("_", " ")}
    </span>
  );
}