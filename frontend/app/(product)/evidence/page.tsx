"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, Download, FileImage, FolderLock, LockKeyhole, LogIn, ShieldCheck, UploadCloud } from "lucide-react";
import { API_URL, getToken } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";
import { useClientSession } from "@/lib/auth-session";
import { PageHeader, Spinner } from "@/components/ui";

export default function EvidencePage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const hasSession = useClientSession();
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  async function exportZip() {
    const token = getToken();
    if (!token) return;
    setExporting(true);
    try {
      const r = await fetch(`${API_URL}/cases/evidence/export`, { headers: { Authorization: `Bearer ${token}` } });
      const b = await r.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = "evidence.zip";
      a.click();
    } finally {
      setExporting(false);
    }
  }

  function upload() {
    const token = getToken();
    if (!token || !file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("file_type", file.type || "document");
    setUploadPct(0);
    setStatus(null);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/uploads/evidence`);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setUploadPct(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      setUploadPct(null);
      if (xhr.status >= 200 && xhr.status < 300) {
        setStatus({ ok: true, text: isBn ? "এনক্রিপ্ট করে সংরক্ষিত হয়েছে" : "Saved and encrypted" });
        setFile(null);
      } else {
        setStatus({ ok: false, text: xhr.responseText || "Upload failed" });
      }
    };
    xhr.onerror = () => {
      setUploadPct(null);
      setStatus({ ok: false, text: isBn ? "আপলোড ব্যর্থ" : "Upload failed" });
    };
    xhr.send(fd);
  }

  const perks = [
    { icon: LockKeyhole, bn: "AES এনক্রিপশন", en: "AES encryption" },
    { icon: ShieldCheck, bn: "SHA-256 প্রমাণ-চিহ্ন", en: "SHA-256 fingerprint" },
    { icon: Download, bn: "যেকোনো সময় ZIP", en: "Export ZIP anytime" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        icon={FolderLock}
        tone="violet"
        title={isBn ? "প্রমাণ ভল্ট" : "Evidence vault"}
        subtitle={isBn ? "চুক্তি, রসিদ, স্ক্রিনশট — নিরাপদে সংরক্ষণ" : "Contracts, receipts, screenshots — stored safely"}
        actions={
          hasSession && (
            <button type="button" onClick={exportZip} disabled={exporting} className="btn-outline">
              {exporting ? <Spinner /> : <Download className="h-4 w-4" />} {isBn ? "ZIP এক্সপোর্ট" : "Export ZIP"}
            </button>
          )
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {perks.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.en} className="card flex items-center gap-3 p-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
                <Icon className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{isBn ? p.bn : p.en}</span>
            </div>
          );
        })}
      </div>

      {!hasSession ? (
        <Link href="/login" className="btn-primary">
          <LogIn className="h-4 w-4" /> {isBn ? "আপলোডের আগে লগইন করুন" : "Log in to upload"}
        </Link>
      ) : (
        <section className="card space-y-4 p-5">
          <input ref={ref} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <button
            type="button"
            onClick={() => ref.current?.click()}
            className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center transition hover:border-violet-400 hover:bg-violet-50/50 dark:border-white/15 dark:hover:bg-violet-500/5"
          >
            {file ? <FileImage className="h-8 w-8 text-violet-500" /> : <UploadCloud className="h-8 w-8 text-slate-400" />}
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {file ? file.name : isBn ? "ফাইল বেছে নিন (ছবি / PDF)" : "Choose a file (image / PDF)"}
            </span>
          </button>
          {uploadPct !== null && (
            <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <motion.div className="h-full bg-violet-500" animate={{ width: `${uploadPct}%` }} />
            </div>
          )}
          <button type="button" onClick={upload} disabled={!file || uploadPct !== null} className="btn-primary w-full py-3">
            {uploadPct !== null ? <Spinner /> : <UploadCloud className="h-4 w-4" />}
            {uploadPct !== null ? `${uploadPct}%` : isBn ? "আপলোড করুন" : "Upload"}
          </button>
          {status && (
            <p className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${status.ok ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"}`}>
              {status.ok && <CheckCircle2 className="h-4 w-4" />} {status.text}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
