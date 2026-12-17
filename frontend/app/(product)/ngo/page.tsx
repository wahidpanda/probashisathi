"use client";

import { api, getToken } from "@/lib/api";
import { clearMeCache } from "@/lib/auth-session";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlarmClock,
  BadgeCheck,
  Building,
  Building2,
  CheckCircle2,
  FileText,
  FileWarning,
  FolderLock,
  Globe2,
  LogOut,
  Mail,
  MessageCircle,
  MousePointerClick,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { NgoAnalytics, type NgoMetrics } from "@/components/NgoAnalytics";
import { EmptyState, PageHeader, Spinner, STATUS_META, StatusBadge } from "@/components/ui";
import { FollowupBadge, FollowupPanel, type FollowupLetter, type FollowupState } from "@/components/Followup";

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
  agency_name?: string | null;
  agency_license?: string | null;
  followup?: FollowupState | null;
  created_at: string;
};

type AgencyRow = {
  key: string;
  license: string | null;
  name: string | null;
  total: number;
  open: number;
  workers: number;
  top_issue: string | null;
  risk: "no_record" | "caution" | "high";
};

type CaseDetail = {
  worker: {
    id: string;
    public_uid: string | null;
    display_name: string | null;
    email_masked?: string | null;
    destination?: string;
    telegram_linked?: boolean;
  };
  complaints: {
    id: string;
    status: string;
    draft_md: string | null;
    ngo_notes: string | null;
    agency_name?: string | null;
    agency_license?: string | null;
    followup?: FollowupState | null;
    latest_followup_letter?: FollowupLetter | null;
    created_at?: string;
  }[];
  violations: { id: string; rule_id: string; severity: string; status: string }[];
  uploads?: { id: string; file_type: string; created_at: string }[];
  recent_chat: { role: string; content: string; channel: string; at: string }[];
  chat_summary?: { total_messages: number };
};

type Tab = "complaints" | "workers";
type DetailTab = "complaints" | "chat" | "files";

function Kpi({
  icon: Icon,
  label,
  value,
  grad,
  delay,
  className = "",
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  grad: string;
  delay: number;
  className?: string;
}) {
  return (
    <motion.div className={`card flex items-center gap-4 p-4 ${className}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${grad}`}>
        <Icon className="h-6 w-6" />
      </span>
      <div>
        <p className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">{value}</p>
        <p className="text-xs font-medium text-slate-500">{label}</p>
      </div>
    </motion.div>
  );
}

export default function NgoPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [booting, setBooting] = useState(true);
  const [loggingIn, setLoggingIn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<Tab>("complaints");
  const [detailTab, setDetailTab] = useState<DetailTab>("complaints");
  const [metrics, setMetrics] = useState<(NgoMetrics & { followups_overdue?: number; followups_due_7d?: number }) | null>(null);
  const [cases, setCases] = useState<WorkerCase[]>([]);
  const [complaints, setComplaints] = useState<ComplaintCard[]>([]);
  const [selectedWorker, setSelectedWorker] = useState<string | null>(null);
  const [focusComplaint, setFocusComplaint] = useState<string | null>(null);
  const [detail, setDetail] = useState<CaseDetail | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [detailLoading, setDetailLoading] = useState(false);
  const [acting, setActing] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [agencies, setAgencies] = useState<AgencyRow[]>([]);

  const loadAll = useCallback(async () => {
    const [dash, caseRows, complaintRows, agencyRows] = await Promise.all([
      api<{ metrics: NgoMetrics & { followups_overdue?: number; followups_due_7d?: number } }>("/ngo/dashboard"),
      api<WorkerCase[]>("/ngo/cases"),
      api<ComplaintCard[]>("/ngo/complaints"),
      api<{ agencies: AgencyRow[] }>("/ngo/agencies").catch(() => ({ agencies: [] as AgencyRow[] })),
    ]);
    setMetrics(dash.metrics);
    setCases(caseRows);
    setComplaints(complaintRows);
    setAgencies(agencyRows.agencies);
    setAuthed(true);
  }, []);

  useEffect(() => {
    if (!getToken()) {
      setBooting(false);
      return;
    }
    loadAll()
      .catch(() => setAuthed(false))
      .finally(() => setBooting(false));
  }, [loadAll]);

  async function login() {
    setError("");
    setLoggingIn(true);
    try {
      const res = await api<{ access_token: string }>("/auth/ngo/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem("access_token", res.access_token);
      clearMeCache();
      await loadAll();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoggingIn(false);
    }
  }

  async function refresh() {
    setRefreshing(true);
    try {
      await loadAll();
      if (selectedWorker) setDetail(await api(`/ngo/cases/${selectedWorker}`));
    } finally {
      setRefreshing(false);
    }
  }

  async function openWorker(workerId: string, complaintId: string | null = null) {
    setSelectedWorker(workerId);
    setFocusComplaint(complaintId);
    setDetailTab("complaints");
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.scrollTo({ top: document.getElementById("ngo-workspace")?.offsetTop ?? 0, behavior: "smooth" });
    }
    if (detail?.worker.id === workerId) return;
    setDetailLoading(true);
    try {
      setDetail(await api(`/ngo/cases/${workerId}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setDetailLoading(false);
    }
  }

  async function actOnComplaint(id: string, approve: boolean, submit: boolean) {
    setActing(id);
    try {
      await api(`/ngo/complaints/${id}/review`, {
        method: "POST",
        body: JSON.stringify({ approve, submit, note: notes[id] || null }),
      });
      setNotes((n) => ({ ...n, [id]: "" }));
      await loadAll();
      if (detail) setDetail(await api(`/ngo/cases/${detail.worker.id}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setActing(null);
    }
  }

  const filteredComplaints = useMemo(() => {
    const q = query.trim().toLowerCase();
    return complaints.filter(
      (c) =>
        (statusFilter === "all" || c.status === statusFilter) &&
        (!q || [c.public_uid, c.display_name, c.preview].some((f) => f?.toLowerCase().includes(q)))
    );
  }, [complaints, query, statusFilter]);

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((c) => !q || [c.public_uid, c.display_name, c.email_masked, c.destination].some((f) => f?.toLowerCase().includes(q)));
  }, [cases, query]);

  if (booting) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-slate-500">
        <Spinner className="h-5 w-5" /> {isBn ? "ড্যাশবোর্ড লোড হচ্ছে…" : "Loading dashboard…"}
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl dark:border-white/10 dark:bg-slate-900 md:grid-cols-2">
        <div className="relative hidden flex-col justify-between bg-gradient-to-br from-slate-800 to-slate-950 p-8 text-white md:flex">
          <div className="grid-bg pointer-events-none absolute inset-0 opacity-20" />
          <div className="relative">
            <Building2 className="h-10 w-10 text-emerald-400" />
            <h2 className="mt-4 text-2xl font-extrabold">{isBn ? "এনজিও পোর্টাল" : "NGO portal"}</h2>
            <p className="mt-2 text-sm text-slate-300">
              {isBn ? "আপনার নিবন্ধিত কর্মীদের কেস, অভিযোগ ও চ্যাট এক জায়গায়।" : "Your registered workers' cases, complaints and chats in one place."}
            </p>
          </div>
          <ul className="relative space-y-3 text-sm text-slate-200">
            {[
              [FileWarning, isBn ? "অভিযোগ অনুমোদন ও জমা" : "Approve & submit complaints"],
              [MessageCircle, isBn ? "কর্মীর চ্যাট ইতিহাস" : "Worker chat history"],
              [ShieldAlert, isBn ? "ঝুঁকি ও লঙ্ঘন ট্র্যাক" : "Track risks & violations"],
            ].map(([Icon, text], i) => {
              const I = Icon as LucideIcon;
              return (
                <li key={i} className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                    <I className="h-4 w-4 text-emerald-300" />
                  </span>
                  {text as string}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="space-y-4 p-6 md:p-8">
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">{isBn ? "এনজিও লগইন" : "NGO sign in"}</h1>
          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          )}
          <div>
            <label className="label">{isBn ? "ইমেইল" : "Email"}</label>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label">{isBn ? "পাসওয়ার্ড" : "Password"}</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && login()}
            />
          </div>
          <button type="button" className="btn-dark w-full py-3" onClick={login} disabled={loggingIn}>
            {loggingIn && <Spinner />} {isBn ? "লগইন" : "Sign in"}
          </button>
          <Link href="/ngo/register" className="block text-center text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400">
            {isBn ? "নতুন এনজিও নিবন্ধন করুন" : "Register a new NGO"}
          </Link>
        </div>
      </div>
    );
  }

  const statusFilters = ["all", "pending_review", "approved", "submitted", "draft"];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Building2}
        tone="slate"
        title={isBn ? "এনজিও ড্যাশবোর্ড" : "NGO dashboard"}
        subtitle={isBn ? "আপনার কর্মীদের কেস, অভিযোগ ও অ্যানালিটিক্স" : "Your workers' cases, complaints and analytics"}
        actions={
          <div className="flex gap-2">
            <button type="button" className="btn-outline" onClick={refresh} disabled={refreshing}>
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} /> {isBn ? "রিফ্রেশ" : "Refresh"}
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                localStorage.removeItem("access_token");
                clearMeCache();
                setAuthed(false);
              }}
            >
              <LogOut className="h-4 w-4" /> {isBn ? "লগআউট" : "Log out"}
            </button>
          </div>
        }
      />

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      )}

      {metrics && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Kpi icon={Users} label={isBn ? "নিবন্ধিত কর্মী" : "Workers"} value={metrics.workers} grad="from-emerald-500 to-teal-600" delay={0} />
            <Kpi icon={FileWarning} label={isBn ? "খোলা অভিযোগ" : "Open complaints"} value={metrics.complaints_open_red} grad="from-amber-500 to-orange-600" delay={0.05} />
            <Kpi icon={ShieldAlert} label={isBn ? "জরুরি লঙ্ঘন" : "Critical"} value={metrics.critical_violations} grad="from-red-500 to-rose-600" delay={0.1} />
            <Kpi icon={MessageCircle} label={isBn ? "চ্যাট (৭ দিন)" : "Chats (7d)"} value={metrics.chat_messages_7d} grad="from-sky-500 to-blue-600" delay={0.15} />
            <Kpi
              icon={AlarmClock}
              label={isBn ? "সময় পার হওয়া ফলো-আপ" : "Overdue follow-ups"}
              value={metrics.followups_overdue ?? 0}
              grad="from-fuchsia-500 to-pink-600"
              delay={0.2}
              className="col-span-2 lg:col-span-1"
            />
          </div>
          <NgoAnalytics metrics={metrics} isBn={isBn} />
          <section className="card p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <Building className="h-4 w-4 text-indigo-600" /> {isBn ? "সবচেয়ে বেশি অভিযোগ পাওয়া এজেন্সি" : "Most-complained agencies"}
              </p>
              <span className="text-[11px] text-slate-400">{isBn ? "আপনার কর্মীদের অভিযোগ থেকে" : "From your workers' complaints"}</span>
            </div>
            {agencies.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                {isBn ? "এখনো কোনো অভিযোগে এজেন্সির নাম/RL নম্বর নেই।" : "No complaint has an agency name or RL number yet."}
              </p>
            ) : (
              <ul className="mt-4 grid gap-x-8 gap-y-3 md:grid-cols-2">
                {agencies.map((a, i) => {
                  const max = agencies[0].total || 1;
                  return (
                    <li key={a.key}>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="min-w-0 truncate font-semibold text-slate-800 dark:text-slate-100">
                          {a.name || a.license} {a.name && a.license && <span className="font-mono text-xs text-slate-400">· {a.license}</span>}
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5 text-xs text-slate-500">
                          <Users className="h-3 w-3" /> {a.workers}
                          <span className={`chip ${a.risk === "high" ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300" : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"}`}>
                            {a.total}
                          </span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                        <motion.div
                          className={`h-full rounded-full ${a.risk === "high" ? "bg-red-500" : "bg-amber-500"}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${(a.total / max) * 100}%` }}
                          transition={{ delay: 0.05 * i, duration: 0.6 }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      <div id="ngo-workspace" className="grid scroll-mt-20 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        {/* Detail — left */}
        <section className={`card min-h-[560px] overflow-hidden lg:sticky lg:top-20 ${selectedWorker ? "" : "hidden lg:block"}`}>
          {!selectedWorker && (
            <div className="flex h-full min-h-[560px] items-center justify-center p-8">
              <EmptyState
                icon={MousePointerClick}
                title={isBn ? "ডান পাশ থেকে একটি কেস বেছে নিন" : "Pick a case from the right"}
                hint={isBn ? "অভিযোগ বা কর্মীর কার্ডে ক্লিক করলে বিস্তারিত এখানে দেখাবে" : "Click a complaint or worker card to see full details here"}
              />
            </div>
          )}
          {selectedWorker && detailLoading && (
            <div className="space-y-4 p-6">
              <div className="skeleton h-16" />
              <div className="skeleton h-10" />
              <div className="skeleton h-40" />
              <div className="skeleton h-40" />
            </div>
          )}
          {selectedWorker && detail && !detailLoading && (
            <motion.div key={detail.worker.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
              <div className="border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-white p-5 dark:border-white/5 dark:from-emerald-500/10 dark:to-transparent">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-xl font-extrabold text-white shadow-lg">
                    {(detail.worker.display_name || detail.worker.public_uid || "?").slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{detail.worker.display_name || detail.worker.public_uid}</h2>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-mono"><BadgeCheck className="h-3.5 w-3.5" />{detail.worker.public_uid}</span>
                      {detail.worker.email_masked && <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{detail.worker.email_masked}</span>}
                      {detail.worker.destination && <span className="inline-flex items-center gap-1"><Globe2 className="h-3.5 w-3.5" />{detail.worker.destination}</span>}
                      {detail.worker.telegram_linked && <span className="inline-flex items-center gap-1 text-sky-600"><Send className="h-3.5 w-3.5" />Telegram</span>}
                    </div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-4 gap-2">
                  {[
                    [isBn ? "অভিযোগ" : "Complaints", detail.complaints.length],
                    [isBn ? "লঙ্ঘন" : "Violations", detail.violations.length],
                    [isBn ? "ফাইল" : "Files", detail.uploads?.length ?? 0],
                    [isBn ? "মেসেজ" : "Messages", detail.chat_summary?.total_messages ?? detail.recent_chat.length],
                  ].map(([l, v]) => (
                    <div key={l as string} className="rounded-xl bg-white/80 p-2 text-center ring-1 ring-slate-100 dark:bg-white/5 dark:ring-white/5">
                      <p className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">{v as number}</p>
                      <p className="text-[10px] font-medium text-slate-500">{l as string}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-1 border-b border-slate-100 px-3 dark:border-white/5">
                {(
                  [
                    ["complaints", FileWarning, isBn ? "অভিযোগ" : "Complaints"],
                    ["chat", MessageCircle, isBn ? "চ্যাট" : "Chat"],
                    ["files", FolderLock, isBn ? "ফাইল ও লঙ্ঘন" : "Files & risks"],
                  ] as [DetailTab, LucideIcon, string][]
                ).map(([key, Icon, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setDetailTab(key)}
                    className={`relative flex items-center gap-1.5 px-3 py-3 text-sm font-semibold transition ${
                      detailTab === key ? "text-emerald-700 dark:text-emerald-400" : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {label}
                    {detailTab === key && <motion.span layoutId="ngo-detail-tab" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-emerald-600" />}
                  </button>
                ))}
              </div>

              <div className="max-h-[640px] overflow-y-auto p-5">
                {detailTab === "complaints" && (
                  <div className="space-y-4">
                    {detail.complaints.length === 0 && <EmptyState icon={FileText} title={isBn ? "কোনো অভিযোগ নেই" : "No complaints"} />}
                    {detail.complaints.map((c) => (
                      <div
                        key={c.id}
                        className={`rounded-2xl border p-4 transition ${
                          focusComplaint === c.id
                            ? "border-emerald-400 ring-4 ring-emerald-500/15"
                            : "border-slate-200 dark:border-white/10"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5">
                            <StatusBadge status={c.status} isBn={isBn} />
                            <FollowupBadge f={c.followup} isBn={isBn} />
                          </span>
                          {c.created_at && <span className="text-[11px] text-slate-400">{new Date(c.created_at).toLocaleString()}</span>}
                        </div>
                        {(c.agency_name || c.agency_license) && (
                          <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                            <Building className="h-3.5 w-3.5" /> {c.agency_name} {c.agency_license && <span className="font-mono">({c.agency_license})</span>}
                          </p>
                        )}
                        <p className="mt-3 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-700 dark:bg-white/5 dark:text-slate-200">
                          {c.draft_md?.replace(/\*\*/g, "")}
                        </p>
                        {c.ngo_notes && (
                          <p className="mt-2 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-800 dark:bg-sky-500/10 dark:text-sky-200">
                            {isBn ? "নোট" : "Note"}: {c.ngo_notes}
                          </p>
                        )}
                        <FollowupPanel
                          key={`${c.id}-${c.status}`}
                          complaintId={c.id}
                          followup={c.followup}
                          latestLetter={c.latest_followup_letter}
                          isBn={isBn}
                          basePath="/ngo/complaints"
                        />
                        {c.status !== "submitted" && (
                          <>
                            <textarea
                              className="input mt-3"
                              rows={2}
                              placeholder={isBn ? "এনজিও নোট / পরবর্তী পদক্ষেপ" : "NGO note / next step"}
                              value={notes[c.id] ?? ""}
                              onChange={(e) => setNotes((n) => ({ ...n, [c.id]: e.target.value }))}
                            />
                            <div className="mt-3 flex flex-wrap gap-2">
                              {c.status !== "approved" && (
                                <button type="button" disabled={acting === c.id} className="btn-outline" onClick={() => actOnComplaint(c.id, true, false)}>
                                  {acting === c.id ? <Spinner /> : <CheckCircle2 className="h-4 w-4 text-sky-600" />} {isBn ? "অনুমোদন" : "Approve"}
                                </button>
                              )}
                              <button type="button" disabled={acting === c.id} className="btn-primary" onClick={() => actOnComplaint(c.id, false, true)}>
                                {acting === c.id ? <Spinner /> : <Send className="h-4 w-4" />} {isBn ? "BMET/OEP-তে জমা" : "Submit to BMET/OEP"}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {detailTab === "chat" && (
                  <ul className="space-y-3">
                    {detail.recent_chat.length === 0 && <EmptyState icon={MessageCircle} title={isBn ? "কোনো চ্যাট নেই" : "No messages yet"} />}
                    {detail.recent_chat.map((m, idx) => (
                      <li key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[85%] ${m.role === "user" ? "text-right" : ""}`}>
                          <span
                            className={`inline-block whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-left text-sm ${
                              m.role === "user"
                                ? "rounded-br-md bg-emerald-600 text-white"
                                : "rounded-bl-md bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-100"
                            }`}
                          >
                            {m.content}
                          </span>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {m.channel} · {new Date(m.at).toLocaleString()}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {detailTab === "files" && (
                  <div className="space-y-5">
                    <div>
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{isBn ? "আপলোড" : "Uploads"}</p>
                      {(detail.uploads?.length ?? 0) === 0 ? (
                        <EmptyState icon={FolderLock} title={isBn ? "কোনো ফাইল নেই" : "No files"} />
                      ) : (
                        <ul className="grid gap-2 sm:grid-cols-2">
                          {detail.uploads!.map((u) => (
                            <li key={u.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-white/10">
                              <FileText className="h-5 w-5 text-violet-500" />
                              <span className="min-w-0">
                                <span className="block truncate font-medium">{u.file_type}</span>
                                <span className="text-[11px] text-slate-400">{new Date(u.created_at).toLocaleDateString()}</span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{isBn ? "লঙ্ঘন" : "Violations"}</p>
                      {detail.violations.length === 0 ? (
                        <EmptyState icon={ShieldAlert} title={isBn ? "কোনো লঙ্ঘন নেই" : "No violations"} />
                      ) : (
                        <ul className="space-y-2">
                          {detail.violations.map((v) => (
                            <li key={v.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm dark:border-white/10">
                              <span className="font-mono text-xs">{v.rule_id}</span>
                              <span className="flex gap-2">
                                <span className={`chip ${v.severity === "critical" || v.severity === "high" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>{v.severity}</span>
                                <span className="chip bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">{v.status}</span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </section>

        {/* List — right */}
        <section className="card overflow-hidden">
          <div className="space-y-3 border-b border-slate-100 p-4 dark:border-white/5">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
              {(
                [
                  ["complaints", FileWarning, isBn ? "অভিযোগ" : "Complaints", complaints.length],
                  ["workers", Users, isBn ? "কর্মী" : "Workers", cases.length],
                ] as [Tab, LucideIcon, string, number][]
              ).map(([key, Icon, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
                    tab === key ? "bg-white text-slate-900 shadow dark:bg-slate-800 dark:text-white" : "text-slate-500"
                  }`}
                >
                  <Icon className="h-4 w-4" /> {label}
                  <span className="rounded-full bg-slate-200 px-1.5 text-[10px] dark:bg-white/10">{count}</span>
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className="input pl-9" placeholder={isBn ? "UID, নাম বা লেখা খুঁজুন…" : "Search UID, name, text…"} value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            {tab === "complaints" && (
              <div className="flex flex-wrap gap-1.5">
                {statusFilters.map((s) => {
                  const n = s === "all" ? complaints.length : complaints.filter((c) => c.status === s).length;
                  const label = s === "all" ? (isBn ? "সব" : "All") : isBn ? STATUS_META[s].bn : STATUS_META[s].en;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatusFilter(s)}
                      className={`chip py-1 transition ${
                        statusFilter === s ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300"
                      }`}
                    >
                      {label} <span className="opacity-60">{n}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="max-h-[720px] space-y-2 overflow-y-auto p-3">
            <AnimatePresence initial={false}>
              {tab === "complaints" &&
                filteredComplaints.map((c) => {
                  const active = focusComplaint === c.id;
                  return (
                    <motion.button
                      key={c.id}
                      type="button"
                      layout
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      onClick={() => openWorker(c.worker_id, c.id)}
                      className={`w-full rounded-xl border p-3.5 text-left transition ${
                        active
                          ? "border-emerald-400 bg-emerald-50/70 ring-2 ring-emerald-500/20 dark:bg-emerald-500/10"
                          : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200">{c.public_uid || "—"}</span>
                        <span className="flex items-center gap-1.5">
                          <FollowupBadge f={c.followup} isBn={isBn} />
                          <StatusBadge status={c.status} isBn={isBn} />
                        </span>
                      </div>
                      {c.display_name && <p className="mt-1 text-xs text-slate-500">{c.display_name}</p>}
                      {(c.agency_name || c.agency_license) && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                          <Building className="h-3 w-3" /> {c.agency_name || c.agency_license}
                        </p>
                      )}
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-700 dark:text-slate-300">{c.preview || "—"}</p>
                      <p className="mt-1.5 text-[10px] text-slate-400">{new Date(c.created_at).toLocaleString()}</p>
                    </motion.button>
                  );
                })}
              {tab === "workers" &&
                filteredCases.map((c) => {
                  const active = selectedWorker === c.worker_id && !focusComplaint;
                  return (
                    <motion.button
                      key={c.worker_id}
                      type="button"
                      layout
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      onClick={() => openWorker(c.worker_id)}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                        active
                          ? "border-emerald-400 bg-emerald-50/70 ring-2 ring-emerald-500/20 dark:bg-emerald-500/10"
                          : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:hover:bg-white/5"
                      }`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-bold text-white">
                        {(c.display_name || c.public_uid || "?").slice(0, 1).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-slate-900 dark:text-white">{c.display_name || c.email_masked}</span>
                        <span className="block font-mono text-[11px] text-slate-500">{c.public_uid} · {c.destination || "—"}</span>
                        <span className="mt-1 flex gap-1.5">
                          <span className="chip bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"><FileWarning className="h-3 w-3" />{c.open_complaints}</span>
                          <span className="chip bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300"><FolderLock className="h-3 w-3" />{c.uploads}</span>
                          {c.open_violations > 0 && <span className="chip bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"><ShieldAlert className="h-3 w-3" />{c.open_violations}</span>}
                        </span>
                      </span>
                    </motion.button>
                  );
                })}
            </AnimatePresence>
            {tab === "complaints" && filteredComplaints.length === 0 && <EmptyState icon={FileWarning} title={isBn ? "কিছু পাওয়া যায়নি" : "Nothing found"} />}
            {tab === "workers" && filteredCases.length === 0 && <EmptyState icon={Users} title={isBn ? "কোনো কর্মী নেই" : "No workers yet"} />}
          </div>
        </section>
      </div>
    </div>
  );
}
