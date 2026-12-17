"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, FileSearch, FileSignature, LogIn, UploadCloud } from "lucide-react";
import { API_URL, formatApiError, getToken } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";
import { useClientSession } from "@/lib/auth-session";
import { PageHeader, Spinner } from "@/components/ui";

type Result = { evidence_id: string; contract_id: string; extracted: Record<string, unknown> | null };

function prettyKey(k: string) {
  return k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function ContractPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const hasSession = useClientSession();
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setFileName(f.name);
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", f);
      const token = getToken();
      const res = await fetch(`${API_URL}/uploads/contract`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      if (!res.ok) throw new Error(formatApiError(await res.text(), res.status));
      setResult(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  const fields = Object.entries(result?.extracted ?? {}).filter(([, v]) => v !== null && v !== "" && typeof v !== "object");

  return (
    <div className="space-y-5">
      <PageHeader
        icon={FileSignature}
        tone="slate"
        title={isBn ? "চুক্তি যাচাই" : "Contract check"}
        subtitle={isBn ? "চুক্তি বা অফার লেটারের ছবি দিন — মূল তথ্য বের করে সংরক্ষণ করি" : "Upload a contract or offer letter — we extract key terms and store it safely"}
      />

      {!hasSession ? (
        <Link href="/login" className="btn-primary">
          <LogIn className="h-4 w-4" /> {isBn ? "আপলোডের আগে লগইন করুন" : "Log in to upload"}
        </Link>
      ) : (
        <>
          <input ref={ref} type="file" accept="image/*,application/pdf" className="hidden" onChange={onFile} />
          <button
            type="button"
            onClick={() => ref.current?.click()}
            disabled={busy}
            className="card flex w-full flex-col items-center justify-center gap-3 border-2 border-dashed p-10 text-center transition hover:border-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-500/5"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              {busy ? <Spinner className="h-6 w-6" /> : <UploadCloud className="h-7 w-7" />}
            </span>
            <span className="font-bold text-slate-900 dark:text-white">
              {busy ? (isBn ? "বিশ্লেষণ হচ্ছে…" : "Analysing…") : isBn ? "চুক্তির ছবি / PDF বেছে নিন" : "Choose contract image / PDF"}
            </span>
            <span className="text-xs text-slate-500">{fileName || (isBn ? "এনক্রিপ্ট হয়ে সংরক্ষিত হবে" : "Stored encrypted")}</span>
          </button>
        </>
      )}

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>}

      {result && (
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
          <p className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" /> {isBn ? "চুক্তি সংরক্ষিত হয়েছে" : "Contract saved"}
          </p>
          {fields.length > 0 ? (
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              {fields.map(([k, v]) => (
                <div key={k} className="rounded-xl bg-slate-50 p-3 dark:bg-white/5">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{prettyKey(k)}</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">{String(v)}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
              <FileSearch className="h-4 w-4" />
              {isBn ? "লেখা পড়া যায়নি — পরিষ্কার ছবি দিন অথবা চ্যাটে প্রশ্ন করুন।" : "Couldn't read the text — try a clearer photo, or ask in chat."}
            </p>
          )}
          <Link href="/chat" className="btn-outline mt-4">
            {isBn ? "এই চুক্তি নিয়ে AI-কে জিজ্ঞাসা করুন" : "Ask the AI about this contract"}
          </Link>
        </motion.section>
      )}
    </div>
  );
}
