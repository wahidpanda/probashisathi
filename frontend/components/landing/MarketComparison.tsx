"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { Check, Minus, Phone, Smartphone, UserX, Users, X, Sparkles, ShieldAlert, Megaphone, Lock } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { BrandLogo } from "@/components/BrandLogo";

type V = "yes" | "part" | "no";

const COLS: { key: string; bn: string; en: string; icon: LucideIcon | null }[] = [
  { key: "fb", bn: "ফেসবুক গ্রুপ", en: "FB / WhatsApp", icon: Users },
  { key: "dalal", bn: "দালাল", en: "Broker", icon: UserX },
  { key: "hotline", bn: "১৬১৩৫", en: "16135", icon: Phone },
  { key: "ami", bn: "আমি প্রবাসী", en: "Ami Probashi", icon: Smartphone },
  { key: "us", bn: "প্রবাসী সাথী", en: "ProbashiSathi", icon: null },
];

const ROWS: { bn: string; en: string; v: [V, V, V, V, V] }[] = [
  { bn: "২৪/৭ বাংলায় উত্তর", en: "24/7 answers in Bangla", v: ["part", "no", "part", "no", "yes"] },
  { bn: "আইনের ধারা সহ উত্তর", en: "Answers cite the law", v: ["no", "no", "part", "no", "yes"] },
  { bn: "চুক্তি ও ফি যাচাই", en: "Contract & fee check", v: ["no", "no", "part", "part", "yes"] },
  { bn: "এনক্রিপ্টেড প্রমাণ ভল্ট", en: "Encrypted evidence vault", v: ["no", "no", "no", "no", "yes"] },
  { bn: "অভিযোগ + এনজিও ট্র্যাকিং", en: "Complaint + NGO tracking", v: ["no", "no", "part", "no", "yes"] },
  { bn: "টেলিগ্রাম + ওয়েব একসাথে", en: "Telegram + web in sync", v: ["part", "no", "no", "no", "yes"] },
  { bn: "বিনামূল্যে ও নিরপেক্ষ", en: "Free & unbiased", v: ["part", "no", "yes", "yes", "yes"] },
];

const PAINS = [
  {
    icon: Megaphone,
    bn: "গুজব নয়, তথ্য",
    en: "Facts, not rumours",
    descBn: "ফেসবুক গ্রুপে ভুল তথ্য ছড়ায় — আমরা সরকারি আইনের সূত্র দেখাই।",
    descEn: "Groups spread wrong info — we show the official legal source.",
  },
  {
    icon: ShieldAlert,
    bn: "দালালের স্বার্থ নেই",
    en: "No broker conflict",
    descBn: "যে ফি নেয়, সে-ই পরামর্শ দেয় — আমরা নিরপেক্ষ, ফি নিই না।",
    descEn: "Brokers advise on fees they collect — we are neutral and free.",
  },
  {
    icon: Lock,
    bn: "প্রমাণ হারায় না",
    en: "Proof that lasts",
    descBn: "ফোন হারালেও চুক্তি ও রসিদ এনক্রিপ্টেড ভল্টে নিরাপদ থাকে।",
    descEn: "Lose your phone, keep your proof — encrypted in the vault.",
  },
];

function Cell({ v, highlight }: { v: V; highlight?: boolean }) {
  if (v === "yes")
    return (
      <span
        className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full md:h-7 md:w-7 ${
          highlight ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/40" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
        }`}
      >
        <Check className="h-3.5 w-3.5 md:h-4 md:w-4" strokeWidth={3} />
      </span>
    );
  if (v === "part")
    return (
      <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 md:h-7 md:w-7">
        <Minus className="h-3.5 w-3.5 md:h-4 md:w-4" strokeWidth={3} />
      </span>
    );
  return (
    <span className="mx-auto flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-white/5 md:h-7 md:w-7">
      <X className="h-3.5 w-3.5 md:h-4 md:w-4" strokeWidth={3} />
    </span>
  );
}

export function MarketComparison() {
  const { locale } = useLocale();
  const isBn = locale === "bn";

  return (
    <section id="compare" className="scroll-mt-20 bg-white py-16 dark:bg-slate-900/40 md:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip bg-sky-100 text-sky-800 dark:bg-sky-500/10 dark:text-sky-300">
            <Sparkles className="h-3 w-3" /> {isBn ? "কেন প্রবাসী সাথী" : "Why ProbashiSathi"}
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white md:text-4xl">
            {isBn ? "বাজারের অন্যদের সাথে তুলনা" : "How we compare"}
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            {isBn
              ? "এখন প্রবাসীরা যেসব জায়গা থেকে সাহায্য নেন — আর প্রবাসী সাথী কোথায় আলাদা"
              : "Where migrant workers look for help today — and what we do differently"}
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PAINS.map((p, i) => {
            const Icon = p.icon;
            return (
              <motion.div
                key={p.en}
                className="card flex gap-4 p-5"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{isBn ? p.bn : p.en}</p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{isBn ? p.descBn : p.descEn}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          className="card mt-8 overflow-hidden"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <table className="w-full table-fixed text-left">
            <colgroup>
              <col className="w-[34%] md:w-[30%]" />
              <col />
              <col />
              <col />
              <col />
              <col className="w-[17%] md:w-[16%]" />
            </colgroup>
            <thead>
              <tr className="border-b border-slate-100 dark:border-white/5">
                <th className="p-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 md:p-4 md:text-xs">
                  {isBn ? "সুবিধা" : "Feature"}
                </th>
                {COLS.map((c) => {
                  const Icon = c.icon;
                  const us = c.key === "us";
                  return (
                    <th
                      key={c.key}
                      className={`p-1.5 text-center align-bottom md:p-4 ${us ? "bg-emerald-50 dark:bg-emerald-500/10" : ""}`}
                    >
                      <span className="flex flex-col items-center gap-1">
                        {us ? (
                          <BrandLogo size={26} />
                        ) : (
                          Icon && (
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-white/5">
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                          )
                        )}
                        <span
                          className={`text-[9px] font-bold leading-tight md:text-xs ${
                            us ? "text-emerald-700 dark:text-emerald-300" : "text-slate-500"
                          }`}
                        >
                          {isBn ? c.bn : c.en}
                        </span>
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <motion.tbody
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.1 }}
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}
            >
              {ROWS.map((r) => (
                <motion.tr
                  key={r.en}
                  className="border-b border-slate-100 last:border-0 dark:border-white/5"
                  variants={{ hidden: { opacity: 0, x: -10 }, show: { opacity: 1, x: 0 } }}
                >
                  <td className="p-2 text-[11px] font-semibold leading-snug text-slate-800 dark:text-slate-200 md:p-4 md:text-sm">
                    {isBn ? r.bn : r.en}
                  </td>
                  {r.v.map((v, ci) => (
                    <td
                      key={ci}
                      className={`p-1.5 text-center md:p-4 ${ci === 4 ? "bg-emerald-50/70 dark:bg-emerald-500/5" : ""}`}
                    >
                      <Cell v={v} highlight={ci === 4} />
                    </td>
                  ))}
                </motion.tr>
              ))}
            </motion.tbody>
          </table>
        </motion.div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5"><Cell v="yes" /> {isBn ? "আছে" : "Yes"}</span>
          <span className="inline-flex items-center gap-1.5"><Cell v="part" /> {isBn ? "আংশিক" : "Partial"}</span>
          <span className="inline-flex items-center gap-1.5"><Cell v="no" /> {isBn ? "নেই" : "No"}</span>
        </div>
        <p className="mx-auto mt-3 max-w-2xl text-center text-[11px] text-slate-400">
          {isBn
            ? "প্রকাশ্য তথ্যের ভিত্তিতে তুলনা। প্রবাসী সাথী সরকারি সেবা (১৬১৩৫, আমি প্রবাসী) প্রতিস্থাপন নয় — সেগুলোর সাথে সংযোগ করে।"
            : "Based on publicly available features. ProbashiSathi complements official services (16135, Ami Probashi) rather than replacing them."}
        </p>
      </div>
    </section>
  );
}
