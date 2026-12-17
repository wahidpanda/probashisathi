"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useLocale } from "@/components/LocaleProvider";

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
  const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (tag) params.set("tag", tag);
    fetch(`${api}/laws?${params}`)
      .then((r) => r.json())
      .then((d) => setItems(d.items || []))
      .catch(() => setItems([]));
  }, [q, tag, api]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-emerald-950 dark:text-emerald-100">
          {isBn ? "আইন, নিয়ম ও সূত্র" : "Laws & official guidance"}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {isBn
            ? "চ্যাটে জিজ্ঞাসা করলে AI এই সূত্রগুলো উল্লেখ করে উত্তর দেয়।"
            : "The AI agent cites these sources when you ask legal questions in chat."}
        </p>
      </div>

      <input
        className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-white/10 dark:bg-slate-900 dark:text-white"
        placeholder={isBn ? "খুঁজুন: ফি, চুক্তি, ভিসা…" : "Search: fee, contract, visa…"}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTag("")}
          className={`rounded-full px-3 py-1 text-xs ${!tag ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-white/10 dark:text-slate-300"}`}
        >
          {isBn ? "সব" : "All"}
        </button>
        {TAGS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTag(t)}
            className={`rounded-full px-3 py-1 text-xs capitalize ${tag === t ? "bg-emerald-600 text-white" : "bg-slate-200 dark:bg-white/10 dark:text-slate-300"}`}
          >
            {t}
          </button>
        ))}
      </div>

      <ul className="space-y-3">
        {items.map((law, i) => (
          <motion.li
            key={law.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-900/80"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
          >
            <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400">[{law.id}] §{law.section}</p>
            <h2 className="mt-1 font-semibold text-slate-900 dark:text-white">{isBn ? law.title_bn : law.title_en}</h2>
            <p className="mt-1 text-xs text-slate-500">{isBn ? law.source_bn : law.source_en}</p>
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{isBn ? law.summary_bn : law.summary_en}</p>
            {law.url && (
              <a href={law.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-emerald-700 underline dark:text-emerald-400">
                {isBn ? "সরকারি লিংক" : "Official link"}
              </a>
            )}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}