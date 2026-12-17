"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, ExternalLink, Scale, Search } from "lucide-react";
import { API_URL } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";
import { EmptyState, PageHeader } from "@/components/ui";

type LawItem = {
  id: string;
  source_en: string;
  source_bn: string;
  section: string;
  title_en: string;
  title_bn: string;
  summary_en: string;
  summary_bn: string;
  tags: string[];
  url?: string;
};

const TAGS = ["fee", "contract", "complaint", "visa", "helpline", "bmet"];

export default function LawsPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [items, setItems] = useState<LawItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const t = setTimeout(() => {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (tag) params.set("tag", tag);
      setLoading(true);
      fetch(`${API_URL}/laws?${params}`, { signal: controller.signal })
        .then((r) => r.json())
        .then((d) => setItems(d.items || []))
        .catch(() => undefined)
        .finally(() => setLoading(false));
    }, 250);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [q, tag]);

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Scale}
        tone="emerald"
        title={isBn ? "আইন, নিয়ম ও সূত্র" : "Laws & official guidance"}
        subtitle={isBn ? "চ্যাটে AI এই সূত্রগুলো উল্লেখ করে উত্তর দেয়" : "The AI cites these sources when answering legal questions"}
      />

      <div className="card space-y-3 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input pl-10"
            placeholder={isBn ? "খুঁজুন: ফি, চুক্তি, ভিসা…" : "Search: fee, contract, visa…"}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["", ...TAGS].map((t) => (
            <button
              key={t || "all"}
              type="button"
              onClick={() => setTag(t)}
              className={`chip py-1 capitalize transition ${
                tag === t ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300"
              }`}
            >
              {t || (isBn ? "সব" : "All")}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {loading && items.length === 0 && Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-36" />)}
        {!loading && items.length === 0 && (
          <div className="md:col-span-2">
            <EmptyState icon={BookOpen} title={isBn ? "কিছু পাওয়া যায়নি" : "Nothing found"} />
          </div>
        )}
        {items.map((law, i) => (
          <motion.article
            key={law.id}
            className="card card-hover flex flex-col p-5"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i, 10) * 0.03 }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="chip bg-emerald-50 font-mono text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">§{law.section}</span>
              <span className="truncate text-[11px] text-slate-400">{isBn ? law.source_bn : law.source_en}</span>
            </div>
            <h2 className="mt-2.5 font-bold text-slate-900 dark:text-white">{isBn ? law.title_bn : law.title_en}</h2>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{isBn ? law.summary_bn : law.summary_en}</p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {law.tags?.slice(0, 3).map((t) => (
                <span key={t} className="chip bg-slate-100 text-slate-500 dark:bg-white/5">#{t}</span>
              ))}
              {law.url && (
                <a href={law.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400">
                  {isBn ? "সরকারি লিংক" : "Official"} <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </motion.article>
        ))}
      </div>
    </div>
  );
}
