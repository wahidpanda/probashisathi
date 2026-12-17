"use client";

import type { LucideIcon } from "lucide-react";
import { CheckCircle2, CircleDashed, Clock3, Send } from "lucide-react";

export function PageHeader({
  icon: Icon,
  title,
  subtitle,
  tone = "emerald",
  actions,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  tone?: "emerald" | "red" | "sky" | "violet" | "amber" | "slate";
  actions?: React.ReactNode;
}) {
  const tones: Record<string, string> = {
    emerald: "from-emerald-500 to-teal-600 shadow-emerald-500/30",
    red: "from-red-500 to-rose-600 shadow-red-500/30",
    sky: "from-sky-500 to-blue-600 shadow-sky-500/30",
    violet: "from-violet-500 to-purple-600 shadow-violet-500/30",
    amber: "from-amber-500 to-orange-600 shadow-amber-500/30",
    slate: "from-slate-600 to-slate-800 shadow-slate-500/30",
  };
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${tones[tone]}`}
        >
          <Icon className="h-6 w-6" strokeWidth={2.2} />
        </span>
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white md:text-2xl">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
      </div>
      {actions}
    </header>
  );
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyState({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 px-6 py-10 text-center dark:border-white/15">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/5">
        <Icon className="h-6 w-6" />
      </span>
      <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">{title}</p>
      {hint && <p className="mt-1 max-w-xs text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export const STATUS_META: Record<
  string,
  { bn: string; en: string; cls: string; dot: string; icon: LucideIcon }
> = {
  draft: {
    bn: "খসড়া",
    en: "Draft",
    cls: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-white/10 dark:text-slate-200 dark:ring-white/10",
    dot: "#94a3b8",
    icon: CircleDashed,
  },
  pending_review: {
    bn: "পেন্ডিং",
    en: "Pending",
    cls: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900",
    dot: "#f59e0b",
    icon: Clock3,
  },
  approved: {
    bn: "অনুমোদিত",
    en: "Approved",
    cls: "bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950/40 dark:text-sky-200 dark:ring-sky-900",
    dot: "#0ea5e9",
    icon: CheckCircle2,
  },
  submitted: {
    bn: "জমা হয়েছে",
    en: "Submitted",
    cls: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900",
    dot: "#10b981",
    icon: Send,
  },
};

export function StatusBadge({ status, isBn }: { status: string; isBn: boolean }) {
  const m = STATUS_META[status] ?? STATUS_META.draft;
  const Icon = m.icon;
  return (
    <span className={`chip ring-1 ${m.cls}`}>
      <Icon className="h-3 w-3" />
      {isBn ? m.bn : m.en}
    </span>
  );
}
