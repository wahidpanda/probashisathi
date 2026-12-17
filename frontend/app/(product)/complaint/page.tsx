"use client";

import { api, getToken } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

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
};

export default function ComplaintPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const [items, setItems] = useState<Complaint[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [legalBn, setLegalBn] = useState("");
  const [legalEn, setLegalEn] = useState("");
  const [draft, setDraft] = useState("");
  const [channel, setChannel] = useState("OEP");
  const [templateKey, setTemplateKey] = useState<string | null>(null);
  const [legalAck, setLegalAck] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [evidenceIds, setEvidenceIds] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  const load = useCallback(async () => {
    const t = await api<{
      templates: Template[];
      legal_notice_bn: string;
      legal_notice_en: string;
    }>("/complaints/templates");
    setTemplates(t.templates);
    setLegalBn(t.legal_notice_bn);
    setLegalEn(t.legal_notice_en);
    if (getToken()) {
      setItems(await api("/complaints/"));
    }
  }, []);

  useEffect(() => {
    load().catch(() => undefined);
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function uploadFile(file: File) {
    const token = getToken();
    if (!token) {
      setMsg(isBn ? "লগইন করুন" : "Please log in");
      return;
    }
    setUploadPct(0);
    setMsg(isBn ? "আপলোড হচ্ছে…" : "Uploading…");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("file_type", file.type.startsWith("image/") ? "image" : "document");

    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${apiUrl}/uploads/evidence`);
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) setUploadPct(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const data = JSON.parse(xhr.responseText) as { id: string };
          setEvidenceIds((ids) => [...ids, data.id]);
          setUploadPct(100);
          setMsg(isBn ? "✓ প্রমাণ সংযুক্ত হয়েছে" : "✓ Evidence attached");
          resolve();
        } else {
          setMsg(xhr.responseText || "Upload failed");
          setUploadPct(null);
          reject();
        }
      };
      xhr.onerror = () => {
        setMsg(isBn ? "আপলোড ব্যর্থ" : "Upload failed");
        setUploadPct(null);
        reject();
      };
      xhr.send(fd);
    });
  }

  async function save(submitForReview: boolean) {
    if (!getToken()) {
      setMsg(isBn ? "লগইন করুন" : "Log in first");
      return;
    }
    if (!legalAck && !editingId) {
      setMsg(isBn ? "সতর্কতা টিক দিন" : "Check the legal notice");
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      if (editingId) {
        await api(`/complaints/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify({
            draft_md: draft,
            channel,
            evidence_ids: evidenceIds,
            submit_for_review: submitForReview,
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
          }),
        });
      }
      setDraft("");
      setEditingId(null);
      setEvidenceIds([]);
      setLegalAck(false);
      setItems(await api("/complaints/"));
      setMsg(submitForReview ? (isBn ? "এনজিওর কাছে পাঠানো হয়েছে" : "Sent to NGO") : isBn ? "খসড়া সেভ" : "Draft saved");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-emerald-950 dark:text-emerald-100">
        {isBn ? "অভিযোগ" : "Complaints"}
      </h1>

      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-min gap-2">
          {templates.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => applyTemplate(t)}
              className="w-36 shrink-0 rounded-xl border border-sky-200 bg-sky-50 px-2 py-2 text-left text-xs font-semibold text-sky-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100"
            >
              {isBn ? t.title_bn : t.title_en}
            </button>
          ))}
        </div>
      </div>

      <section className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-sm dark:border-amber-800 dark:bg-amber-950/30">
        <p className="whitespace-pre-wrap text-amber-950 dark:text-amber-100">{isBn ? legalBn : legalEn}</p>
        <label className="mt-3 flex cursor-pointer items-start gap-2 text-xs">
          <input type="checkbox" checked={legalAck} onChange={(e) => setLegalAck(e.target.checked)} className="mt-1" />
          <span>
            {isBn
              ? "আমি বুঝেছি — সত্য তথ্য ও প্রমাণ দেব; মিথ্যা অভিযোগের দায় আমার।"
              : "I understand — I will submit truthful facts and evidence."}
          </span>
        </label>
      </section>

      <section className="space-y-3 rounded-2xl border bg-white p-4 dark:border-white/10 dark:bg-slate-900/80">
        <p className="text-xs font-medium text-slate-500">
          {editingId ? (isBn ? "সম্পাদনা" : "Editing") : isBn ? "নতুন খসড়া" : "New draft"}
        </p>
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          className="w-full rounded-lg border p-2 text-sm dark:border-white/10 dark:bg-slate-950"
        >
          <option value="OEP">OEP</option>
          <option value="BMET">BMET</option>
        </select>
        <textarea
          className="min-h-[200px] w-full rounded-xl border p-3 text-sm dark:border-white/10 dark:bg-slate-950"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={isBn ? "ঘটনা, তারিখ, প্রমাণ…" : "Facts, dates, evidence…"}
        />
        <input
          type="file"
          accept="image/*,.pdf"
          className="block w-full text-xs"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) uploadFile(f).catch(() => undefined);
          }}
        />
        {uploadPct !== null && (
          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${uploadPct}%` }}
            />
          </div>
        )}
        {evidenceIds.length > 0 && (
          <p className="text-xs text-emerald-700">
            {isBn ? "সংযুক্ত ফাইল" : "Attached"}: {evidenceIds.length}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => save(false)}
            className="rounded-xl bg-slate-700 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {busy ? "…" : isBn ? "খসড়া সেভ" : "Save draft"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => save(true)}
            className="rounded-xl bg-emerald-700 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {isBn ? "এনজিওতে পাঠান" : "Send to NGO"}
          </button>
        </div>
        {msg && <p className="text-sm text-slate-600">{msg}</p>}
        {!getToken() && (
          <Link href="/login" className="text-sm text-emerald-700 underline">
            {isBn ? "লগইন" : "Login"}
          </Link>
        )}
      </section>

      <h2 className="font-semibold">{isBn ? "আমার অভিযোগ" : "My complaints"}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((c) => (
          <article
            key={c.id}
            className={`rounded-2xl border p-3 text-sm shadow-sm ${
              c.status === "submitted"
                ? "border-emerald-300 bg-emerald-50/50 dark:border-emerald-800"
                : c.status === "pending_review" || c.status === "draft"
                  ? "border-red-200 bg-red-50/30 dark:border-red-900/50"
                  : "border-slate-200 bg-white dark:bg-slate-900/80"
            }`}
          >
            <div className="flex justify-between gap-2">
              <span className="text-xs font-bold uppercase text-slate-500">{c.status}</span>
              <span className="text-xs text-slate-400">{c.channel}</span>
            </div>
            <pre className="mt-2 line-clamp-6 whitespace-pre-wrap text-xs">{c.draft_md}</pre>
            {(c.evidence_ids?.length ?? 0) > 0 && (
              <p className="mt-1 text-[10px] text-emerald-700">
                {c.evidence_ids?.length} {isBn ? "প্রমাণ" : "files"}
              </p>
            )}
            {(c.status === "draft" || c.status === "pending_review") && (
              <button type="button" className="mt-2 text-xs font-medium text-sky-700 underline" onClick={() => startEdit(c)}>
                {isBn ? "সম্পাদনা" : "Edit"}
              </button>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}