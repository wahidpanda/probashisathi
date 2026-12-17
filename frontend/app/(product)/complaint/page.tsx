"use client";

import { api, API_URL, getToken } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  Banknote,
  Building,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FilePenLine,
  FileSignature,
  FileWarning,
  HandMetal,
  Inbox,
  Paperclip,
  PenSquare,
  Save,
  Send,
  UploadCloud,
  X,
} from "lucide-react";
import { EmptyState, PageHeader, Spinner, STATUS_META, StatusBadge } from "@/components/ui";
import { FollowupBadge, FollowupPanel, type FollowupLetter, type FollowupState } from "@/components/Followup";

type Template = {
  key: string;
  title_bn: string;
  title_en: string;
  body_bn: string;
  body_en: string;
  channel: string;
};

type Complaint = {
  id: string;
  status: string;
  channel: string;
  draft_md?: string;
  evidence_ids?: string[];
  template_key?: string;
  ngo_notes?: string | null;
  agency_name?: string | null;
  agency_license?: string | null;
  followup?: FollowupState | null;
  latest_followup_letter?: FollowupLetter | null;
  created_at?: string;
};

type AgencyReport = { total_complaints: number; risk: "no_record" | "caution" | "high"; license: string | null };

const TEMPLATE_ICONS: Record<string, LucideIcon> = {
  unpaid_wage: Banknote,
  illegal_fee: AlertTriangle,
  contract_breach: FileSignature,
  harassment: HandMetal,
};

const FILTERS = ["all", "pending_review", "approved", "submitted", "draft"] as const;

export default function ComplaintPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const [items, setItems] = useState<Complaint[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [legalBn, setLegalBn] = useState("");
  const [legalEn, setLegalEn] = useState("");
  const [draft, setDraft] = useState("");
  const [channel, setChannel] = useState("OEP");
  const [templateKey, setTemplateKey] = useState<string | null>(null);
  const [legalAck, setLegalAck] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState<"draft" | "send" | null>(null);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [evidenceIds, setEvidenceIds] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [hasSession, setHasSession] = useState(false);
  const [mobileView, setMobileView] = useState<"form" | "list">("form");
  const [agencyName, setAgencyName] = useState("");
  const [agencyLicense, setAgencyLicense] = useState("");
  const [agencyReport, setAgencyReport] = useState<AgencyReport | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = agencyLicense.trim() || agencyName.trim();
    setAgencyReport(null);
    if (q.length < 2 || !getToken()) return;
    const t = setTimeout(() => {
      api<AgencyReport>(`/checks/agency?q=${encodeURIComponent(q)}`)
        .then(setAgencyReport)
        .catch(() => undefined);
    }, 500);
    return () => clearTimeout(t);
  }, [agencyLicense, agencyName]);

  const load = useCallback(async () => {
    const authed = !!getToken();
    setHasSession(authed);
    const [t, list] = await Promise.all([
      api<{ templates: Template[]; legal_notice_bn: string; legal_notice_en: string }>("/complaints/templates"),
      authed ? api<Complaint[]>("/complaints/").catch(() => []) : Promise.resolve([] as Complaint[]),
    ]);
    setTemplates(t.templates);
    setLegalBn(t.legal_notice_bn);
    setLegalEn(t.legal_notice_en);
    setItems(list);
  }, []);

  useEffect(() => {
    load()
      .catch(() => undefined)
      .finally(() => setListLoading(false));
  }, [load]);

  function applyTemplate(t: Template) {
    setTemplateKey(t.key);
    setChannel(t.channel);
    setDraft(isBn ? t.body_bn : t.body_en);
    setEditingId(null);
  }

  function startEdit(c: Complaint) {
    if (c.status !== "draft" && c.status !== "pending_review") return;
    setEditingId(c.id);
    setDraft(c.draft_md || "");
    setChannel(c.channel);
    setEvidenceIds(c.evidence_ids || []);
    setTemplateKey(c.template_key || null);
    setAgencyName(c.agency_name || "");
    setAgencyLicense(c.agency_license || "");
    setMobileView("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setDraft("");
    setEvidenceIds([]);
    setTemplateKey(null);
    setAgencyName("");
    setAgencyLicense("");
  }

  async function uploadFile(file: File) {
    const token = getToken();
    if (!token) {
      setMsg({ ok: false, text: isBn ? "আগে লগইন করুন" : "Please log in first" });
      return;
    }
    setUploadPct(0);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("file_type", file.type.startsWith("image/") ? "image" : "document");
    await new Promise<void>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_URL}/uploads/evidence`);
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) setUploadPct(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const data = JSON.parse(xhr.responseText) as { id: string };
          setEvidenceIds((ids) => [...ids, data.id]);
          setMsg({ ok: true, text: isBn ? "প্রমাণ সংযুক্ত হয়েছে" : "Evidence attached" });
        } else {
          setMsg({ ok: false, text: xhr.responseText || "Upload failed" });
        }
        setUploadPct(null);
        resolve();
      };
      xhr.onerror = () => {
        setMsg({ ok: false, text: isBn ? "আপলোড ব্যর্থ" : "Upload failed" });
        setUploadPct(null);
        resolve();
      };
      xhr.send(fd);
    });
  }

  async function save(submitForReview: boolean) {
    if (!getToken()) {
      setMsg({ ok: false, text: isBn ? "আগে লগইন করুন" : "Log in first" });
      return;
    }
    if (!draft.trim()) {
      setMsg({ ok: false, text: isBn ? "অভিযোগের বিবরণ লিখুন" : "Write the complaint details" });
      return;
    }
    if (!legalAck && !editingId) {
      setMsg({ ok: false, text: isBn ? "আইনি সতর্কতায় টিক দিন" : "Please accept the legal notice" });
      return;
    }
    setBusy(submitForReview ? "send" : "draft");
    setMsg(null);
    try {
      if (editingId) {
        await api(`/complaints/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify({
            draft_md: draft,
            channel,
            evidence_ids: evidenceIds,
            submit_for_review: submitForReview,
            agency_name: agencyName,
            agency_license: agencyLicense,
          }),
        });
      } else {
        await api("/complaints/", {
          method: "POST",
          body: JSON.stringify({
            draft_md: draft,
            channel,
            template_key: templateKey,
            evidence_ids: evidenceIds,
            submit_for_review: submitForReview,
            legal_ack: true,
            agency_name: agencyName || null,
            agency_license: agencyLicense || null,
          }),
        });
      }
      resetForm();
      setLegalAck(false);
      setItems(await api("/complaints/"));
      setMobileView("list");
      setMsg({
        ok: true,
        text: submitForReview ? (isBn ? "এনজিওর কাছে পাঠানো হয়েছে" : "Sent to your NGO") : isBn ? "খসড়া সেভ হয়েছে" : "Draft saved",
      });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
    }
  }

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    items.forEach((i) => (c[i.status] = (c[i.status] ?? 0) + 1));
    return c;
  }, [items]);
  const visible = filter === "all" ? items : items.filter((i) => i.status === filter);

  return (
    <div>
      <PageHeader
        icon={FileWarning}
        tone="sky"
        title={isBn ? "অভিযোগ" : "Complaints"}
        subtitle={isBn ? "টেমপ্লেট বেছে নিন, প্রমাণ জুড়ুন, এনজিওতে পাঠান" : "Pick a template, attach proof, send to your NGO"}
      />

      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5 lg:hidden">
        {(
          [
            ["form", PenSquare, isBn ? "নতুন অভিযোগ" : "New complaint"],
            ["list", Inbox, `${isBn ? "আমার অভিযোগ" : "My complaints"} (${items.length})`],
          ] as ["form" | "list", LucideIcon, string][]
        ).map(([key, Icon, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setMobileView(key)}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
              mobileView === key ? "bg-white text-slate-900 shadow dark:bg-slate-800 dark:text-white" : "text-slate-500"
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Form — left */}
        <div className={`space-y-5 ${mobileView === "list" ? "hidden lg:block" : ""}`}>
          <section>
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              {isBn ? "১. টেমপ্লেট বেছে নিন" : "1. Choose a template"}
            </p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {templates.length === 0 && Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-24" />)}
              {templates.map((t) => {
                const Icon = TEMPLATE_ICONS[t.key] ?? FilePenLine;
                const active = templateKey === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => applyTemplate(t)}
                    className={`card card-hover flex flex-col items-start gap-2 p-3.5 text-left ${
                      active ? "border-sky-400 ring-4 ring-sky-500/15 dark:border-sky-600" : ""
                    }`}
                  >
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${active ? "bg-sky-600 text-white" : "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300"}`}>
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="text-sm font-bold leading-tight text-slate-900 dark:text-white">{isBn ? t.title_bn : t.title_en}</span>
                    <span className="chip bg-slate-100 text-slate-500 dark:bg-white/5">{t.channel}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card space-y-4 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {editingId ? (isBn ? "অভিযোগ সম্পাদনা" : "Editing complaint") : isBn ? "২. বিবরণ লিখুন" : "2. Write the details"}
              </p>
              {editingId && (
                <button type="button" onClick={resetForm} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-red-600">
                  <X className="h-3.5 w-3.5" /> {isBn ? "বাতিল" : "Cancel edit"}
                </button>
              )}
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-white/5">
              {["OEP", "BMET"].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setChannel(c)}
                  className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                    channel === c ? "bg-white text-slate-900 shadow dark:bg-slate-800 dark:text-white" : "text-slate-500"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
              <div>
                <label className="label">{isBn ? "এজেন্সির নাম" : "Agency name"}</label>
                <div className="relative">
                  <Building className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input className="input pl-9" value={agencyName} onChange={(e) => setAgencyName(e.target.value)} placeholder={isBn ? "যেমন: ABC Overseas" : "e.g. ABC Overseas"} />
                </div>
              </div>
              <div>
                <label className="label">{isBn ? "RL নম্বর" : "RL licence"}</label>
                <input className="input font-mono" value={agencyLicense} onChange={(e) => setAgencyLicense(e.target.value)} placeholder="RL-1234" />
              </div>
            </div>
            <AnimatePresence>
              {agencyReport && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-xs font-medium ${
                    agencyReport.risk === "high"
                      ? "bg-red-50 text-red-800 dark:bg-red-500/10 dark:text-red-300"
                      : agencyReport.risk === "caution"
                        ? "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300"
                        : "bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300"
                  }`}
                >
                  <span>
                    {agencyReport.total_complaints > 0
                      ? isBn
                        ? `এই এজেন্সির বিরুদ্ধে আগে ${agencyReport.total_complaints}টি অভিযোগ আছে`
                        : `${agencyReport.total_complaints} earlier complaint(s) against this agency`
                      : isBn
                        ? "আমাদের কাছে এই এজেন্সির কোনো অভিযোগ নেই"
                        : "No earlier complaints on record"}
                  </span>
                  <Link href={`/check?q=${encodeURIComponent(agencyLicense || agencyName)}`} className="shrink-0 font-bold underline">
                    {isBn ? "বিস্তারিত" : "Details"}
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>

            <textarea
              className="input min-h-[220px] font-mono text-[13px] leading-relaxed"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={isBn ? "ঘটনা, তারিখ, এজেন্সির নাম, টাকার পরিমাণ…" : "What happened, dates, agency name, amounts…"}
            />

            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadFile(f);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploadPct !== null}
                className="flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm font-medium text-slate-600 transition hover:border-violet-400 hover:bg-violet-50 hover:text-violet-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-violet-500/10"
              >
                <UploadCloud className="h-5 w-5" />
                {uploadPct !== null
                  ? `${isBn ? "আপলোড হচ্ছে" : "Uploading"} ${uploadPct}%`
                  : isBn
                    ? "প্রমাণ যুক্ত করুন (ছবি / PDF)"
                    : "Attach evidence (image / PDF)"}
              </button>
              {uploadPct !== null && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <motion.div className="h-full bg-violet-500" animate={{ width: `${uploadPct}%` }} />
                </div>
              )}
              {evidenceIds.length > 0 && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300">
                  <Paperclip className="h-3.5 w-3.5" /> {evidenceIds.length} {isBn ? "টি ফাইল সংযুক্ত" : "file(s) attached"}
                </p>
              )}
            </div>

            {!editingId && (
              <label className="flex cursor-pointer gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm dark:border-amber-900/60 dark:bg-amber-500/10">
                <input type="checkbox" checked={legalAck} onChange={(e) => setLegalAck(e.target.checked)} className="mt-1 h-4 w-4 accent-emerald-600" />
                <span>
                  <span className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="h-4 w-4" /> {isBn ? "আইনি সতর্কতা" : "Legal notice"}
                  </span>
                  <span className="mt-1 block whitespace-pre-wrap text-xs leading-relaxed text-amber-900/80 dark:text-amber-100/80">
                    {isBn ? legalBn : legalEn}
                  </span>
                </span>
              </label>
            )}

            <AnimatePresence>
              {msg && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${
                    msg.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"
                  }`}
                >
                  {msg.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />} {msg.text}
                </motion.p>
              )}
            </AnimatePresence>

            {!hasSession && !listLoading ? (
              <Link href="/login" className="btn-primary w-full py-3">
                {isBn ? "অভিযোগ করতে লগইন করুন" : "Log in to file a complaint"}
              </Link>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button type="button" disabled={!!busy} onClick={() => save(false)} className="btn-outline py-3">
                  {busy === "draft" ? <Spinner /> : <Save className="h-4 w-4" />} {isBn ? "খসড়া সেভ" : "Save draft"}
                </button>
                <button type="button" disabled={!!busy} onClick={() => save(true)} className="btn-primary py-3">
                  {busy === "send" ? <Spinner /> : <Send className="h-4 w-4" />} {isBn ? "এনজিওতে পাঠান" : "Send to NGO"}
                </button>
              </div>
            )}
          </section>
        </div>

        {/* My complaints — right */}
        <aside className={`card overflow-hidden lg:sticky lg:top-20 ${mobileView === "form" ? "hidden lg:block" : ""}`}>
          <div className="border-b border-slate-100 p-4 dark:border-white/5">
            <p className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <Inbox className="h-4 w-4 text-sky-600" /> {isBn ? "আমার অভিযোগ" : "My complaints"}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {(
                [
                  ["pending_review", Clock3],
                  ["approved", CheckCircle2],
                  ["submitted", Send],
                ] as [string, LucideIcon][]
              ).map(([s, Icon]) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilter(filter === s ? "all" : (s as typeof filter))}
                  className={`rounded-xl p-2.5 text-center ring-1 transition ${STATUS_META[s].cls} ${filter === s ? "ring-2" : ""}`}
                >
                  <Icon className="mx-auto h-4 w-4" />
                  <p className="mt-1 text-lg font-extrabold tabular-nums">{counts[s] ?? 0}</p>
                  <p className="text-[10px] font-semibold">{isBn ? STATUS_META[s].bn : STATUS_META[s].en}</p>
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`chip py-1 transition ${
                    filter === f ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-300"
                  }`}
                >
                  {f === "all" ? (isBn ? "সব" : "All") : isBn ? STATUS_META[f].bn : STATUS_META[f].en}
                  <span className="opacity-60">{counts[f] ?? 0}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="max-h-[calc(100vh-18rem)] min-h-[200px] space-y-2.5 overflow-y-auto p-3">
            {listLoading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-24" />)}
            {!listLoading && visible.length === 0 && (
              <EmptyState
                icon={Inbox}
                title={isBn ? "এখানে কোনো অভিযোগ নেই" : "No complaints here"}
                hint={isBn ? "বাম পাশের ফর্ম থেকে প্রথম অভিযোগ করুন" : "File your first complaint using the form"}
              />
            )}
            <AnimatePresence initial={false}>
              {visible.map((c) => {
                const editable = c.status === "draft" || c.status === "pending_review";
                return (
                  <motion.article
                    key={c.id}
                    layout
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className={`rounded-xl border p-3.5 text-sm transition ${
                      editingId === c.id ? "border-sky-400 ring-2 ring-sky-500/20" : "border-slate-200 dark:border-white/10"
                    }`}
                    style={{ borderLeftWidth: 4, borderLeftColor: STATUS_META[c.status]?.dot }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={c.status} isBn={isBn} />
                      <span className="flex items-center gap-1.5">
                        <FollowupBadge f={c.followup} isBn={isBn} />
                        <span className="chip bg-slate-100 text-slate-500 dark:bg-white/5">{c.channel}</span>
                      </span>
                    </div>
                    {(c.agency_name || c.agency_license) && (
                      <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                        <Building className="h-3 w-3" /> {c.agency_name} {c.agency_license && <span className="font-mono">({c.agency_license})</span>}
                      </p>
                    )}
                    <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {c.draft_md?.replace(/\*\*/g, "")}
                    </p>
                    {c.ngo_notes && (
                      <p className="mt-2 rounded-lg bg-sky-50 px-2.5 py-1.5 text-[11px] text-sky-800 dark:bg-sky-500/10 dark:text-sky-200">
                        {isBn ? "এনজিও" : "NGO"}: {c.ngo_notes}
                      </p>
                    )}
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        {(c.evidence_ids?.length ?? 0) > 0 && (
                          <>
                            <Paperclip className="h-3 w-3" /> {c.evidence_ids?.length}
                          </>
                        )}
                      </span>
                      <span className="flex items-center gap-3">
                        {editable && (
                          <button type="button" onClick={() => startEdit(c)} className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline dark:text-sky-400">
                            <PenSquare className="h-3.5 w-3.5" /> {isBn ? "সম্পাদনা" : "Edit"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setExpandedId(expandedId === c.id ? null : c.id)}
                          className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          {isBn ? "ফলো-আপ" : "Follow-up"}
                          <ChevronDown className={`h-3.5 w-3.5 transition ${expandedId === c.id ? "rotate-180" : ""}`} />
                        </button>
                      </span>
                    </div>
                    {expandedId === c.id && (
                      <FollowupPanel
                        complaintId={c.id}
                        followup={c.followup}
                        latestLetter={c.latest_followup_letter}
                        isBn={isBn}
                        basePath="/complaints"
                      />
                    )}
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        </aside>
      </div>
    </div>
  );
}
