"use client";

import { motion } from "framer-motion";
import { useLocale } from "@/components/LocaleProvider";

const STEPS = [
  { n: 1, bn: "লগইন + এনজিও", en: "Login + NGO", descBn: "ইমেইল → কোড → এনজিও বেছে নিন", descEn: "Email → code → pick NGO" },
  { n: 2, bn: "চ্যাট / বট", en: "Chat / bot", descBn: "বাংলায় প্রশ্ন, ভয়েস, ছবি", descEn: "Bangla Q&A, voice, photos" },
  { n: 3, bn: "AI + আইন", en: "AI + laws", descBn: "BMET/OEP নিয়ম মিলিয়ে বোঝায়", descEn: "Checks BMET/OEP rules" },
  { n: 4, bn: "প্রমাণ সেভ", en: "Save proof", descBn: "এনক্রিপ্টেড আপলোড", descEn: "Encrypted uploads" },
  { n: 5, bn: "অভিযোগ", en: "Complaint", descBn: "টেমপ্লেট + এনজিও রিভিউ", descEn: "Templates + NGO review" },
  { n: 6, bn: "অ্যাকশন", en: "Action", descBn: "এনজিও জমা / সমাধান ট্র্যাক", descEn: "NGO submit & track" },
];

function Arrow() {
  return (
    <motion.div
      className="hidden items-center justify-center md:flex"
      initial={{ opacity: 0, scaleX: 0 }}
      whileInView={{ opacity: 1, scaleX: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
    >
      <div className="h-0.5 w-full max-w-[40px] bg-gradient-to-r from-emerald-400 to-teal-500" />
      <span className="text-emerald-500">›</span>
    </motion.div>
  );
}

export function HorizontalHowItWorks() {
  const { locale, t } = useLocale();
  const isBn = locale === "bn";
  const rows = [STEPS.slice(0, 3), STEPS.slice(3, 6)];

  return (
    <section id="flow" className="bg-gradient-to-b from-slate-50 to-white py-14 dark:from-slate-950 dark:to-slate-900">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-center text-3xl font-bold text-slate-900 dark:text-white">{t.flowTitle}</h2>
        <p className="mt-2 text-center text-sm text-slate-600 dark:text-slate-300">
          {isBn ? "বাম থেকে ডান — এক লাইনে পুরো যাত্রা" : "Left to right — your whole journey in one view"}
        </p>
        <div className="mt-10 space-y-6">
          {rows.map((row, ri) => (
            <div key={ri} className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-stretch">
              {row.flatMap((step, i) => {
                const card = (
                  <motion.article
                    key={step.n}
                    className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-md dark:border-emerald-900/40 dark:bg-slate-800/90"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: (ri * 3 + i) * 0.08 }}
                    whileHover={{ y: -4, boxShadow: "0 12px 40px rgba(16,185,129,0.15)" }}
                  >
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
                      {step.n}
                    </span>
                    <h3 className="mt-2 text-sm font-bold text-emerald-900 dark:text-emerald-100">
                      {isBn ? step.bn : step.en}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {isBn ? step.descBn : step.descEn}
                    </p>
                  </motion.article>
                );
                if (i === 0) return [card];
                return [<Arrow key={`arr-${ri}-${i}`} />, card];
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}