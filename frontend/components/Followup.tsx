"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlarmClock, Check, Copy, Download, FileText, Hourglass, Sparkles } from "lucide-react";
import { api, downloadFile } from "@/lib/api";
import { Spinner } from "@/components/ui";

export type FollowupState = {
  stage: "draft" | "ngo_review" | "ngo_submit" | "authority";
  label_bn: string;
  label_en: string;
  action_bn: string;
  action_en: string;
  started_at: string;
  due_at: string;
  window_days: number;
  days_left: number;
  overdue: boolean;
  followup_letter_ready: boolean;
};

export type FollowupLetter = { at: string; lang: string; text: string; source: string };

function toBnDigits(s: string | number) {
  return String(s).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
}

export function FollowupBadge({ f, isBn }: { f?: FollowupState | null; isBn: boolean }) {
  if (!f) return null;
  const n = Math.abs(f.days_left);
  const num = isBn ? toBnDigits(n) : String(n);
  const text = f.overdue
    ? isBn
      ? `${num} দিন পার`
      : `${num}d overdue`
    : isBn
      ? `${num} দিন বাকি`
      : `${num}d left`;
  const cls = f.overdue
    ? "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30"
    : f.days_left <= 2
      ? "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30"
      : "bg-slate-50 text-slate-600 ring-slate-200 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10";
  const Icon = f.overdue ? AlarmClock : Hourglass;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${cls}`} title={isBn ? f.label_bn : f.label_en}>
      <Icon className="h-3 w-3" /> {text}
    </span>
  );
}

function Timeline({ f, isBn }: { f: FollowupState; isBn: boolean }) {
  const elapsed = Math.max(0, f.window_days - f.days_left);
  const pct = Math.min(100, Math.round((elapsed / f.window_days) * 100));
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
        <span>{isBn ? f.label_bn : f.label_en}</span>
        <span>
          {isBn ? "শেষ তারিখ" : "Due"}: {new Date(f.due_at).toLocaleDateString(isBn ? "bn-BD" : "en-GB")}
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
        <motion.div
          className={`h-full rounded-full ${f.overdue ? "bg-red-500" : pct > 70 ? "bg-amber-500" : "bg-emerald-500"}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6 }}
        />
      </div>
      <p className="mt-1.5 text-[11px] text-slate-500">{isBn ? f.action_bn : f.action_en}</p>
    </div>
  );
}

export function FollowupPanel({
  complaintId,
  followup,
  latestLetter,
  isBn,
  basePath,
  onChanged,
}: {
  complaintId: string;
  followup?: FollowupState | null;
  latestLetter?: FollowupLetter | null;
  isBn: boolean;
  basePath: "/complaints" | "/ngo/complaints";
  onChanged?: () => void;
}) {
  const [letter, setLetter] = useState<string | null>(latestLetter?.text ?? null);
  const [busy, setBusy] = useState<"letter" | "pack" | null>(null);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState("");

  if (!followup) return null;
  const canLetter = followup.stage !== "draft";

  async function makeLetter() {
    setBusy("letter");
    setErr("");
    try {
      const res = await api<{ text: string }>(`${basePath}/${complaintId}/followup-letter`, {
        method: "POST",
        body: JSON.stringify({ lang: isBn ? "bn" : "en" }),
        timeoutMs: 90_000,
      });
      setLetter(res.text);
      onChanged?.();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  async function pack() {
    setBusy("pack");
    setErr("");
    try {
      await downloadFile(`${basePath}/${complaintId}/pack`, `complaint-${complaintId.slice(0, 8)}.zip`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-white/10 dark:bg-white/[0.03]">
      <Timeline f={followup} isBn={isBn} />
      <div className="flex flex-wrap gap-2">
        {canLetter && (
          <button
            type="button"
            onClick={makeLetter}
            disabled={!!busy}
            className={`btn py-1.5 text-xs ${followup.overdue ? "btn-primary" : "btn-outline"}`}
          >
            {busy === "letter" ? <Spinner /> : <Sparkles className="h-3.5 w-3.5" />}
            {letter ? (isBn ? "নতুন তাগাদা চিঠি" : "Redraft follow-up") : isBn ? "AI তাগাদা চিঠি" : "AI follow-up letter"}
          </button>
        )}
        <button type="button" onClick={pack} disabled={!!busy} className="btn-outline py-1.5 text-xs">
          {busy === "pack" ? <Spinner /> : <Download className="h-3.5 w-3.5" />} {isBn ? "জমার প্যাক (ZIP)" : "Filing pack (ZIP)"}
        </button>
      </div>
      {err && <p className="text-xs text-red-600">{err}</p>}
      <AnimatePresence>
        {letter && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="rounded-xl border border-emerald-200 bg-white dark:border-emerald-900/50 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-emerald-100 px-3 py-2 dark:border-emerald-900/40">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <FileText className="h-3.5 w-3.5" /> {isBn ? "তাগাদা চিঠি" : "Follow-up letter"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(letter);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-emerald-700"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? (isBn ? "কপি হয়েছে" : "Copied") : isBn ? "কপি" : "Copy"}
                </button>
              </div>
              <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap p-3 font-sans text-xs leading-relaxed text-slate-700 dark:text-slate-200">{letter}</pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
