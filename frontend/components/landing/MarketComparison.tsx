"use client";

import { motion } from "framer-motion";
import { useLocale } from "@/components/LocaleProvider";
import { BrandLogo } from "@/components/BrandLogo";

type Row = { labelBn: string; labelEn: string; fb: string; agent: string; us: string };

const ROWS: Row[] = [
  { labelBn: "২৪/৭ বাংলা AI সহায়তা", labelEn: "24/7 Bangla AI help", fb: "—", agent: "—", us: "✓" },
  { labelBn: "আইন ভিত্তি (BMET/OEP)", labelEn: "Law-backed answers", fb: "—", agent: "?", us: "✓" },
  { labelBn: "এনক্রিপ্টেড প্রমাণ ভল্ট", labelEn: "Encrypted evidence", fb: "—", agent: "—", us: "✓" },
  { labelBn: "অভিযোগ টেমপ্লেট + এনজিও", labelEn: "Complaints + NGO review", fb: "—", agent: "আংশিক", us: "✓" },
  { labelBn: "টেলিগ্রাম + ওয়েব সিঙ্ক", labelEn: "Telegram + web sync", fb: "চ্যাট মাত্র", agent: "ফোন", us: "✓" },
  { labelBn: "স্বচ্ছতা / অডিট", labelEn: "Transparency / audit", fb: "—", agent: "—", us: "✓" },
];

export function MarketComparison() {
  const { locale } = useLocale();
  const isBn = locale === "bn";

  return (
    <section className="py-16 md:py-20">
      <div className="mx-auto max-w-5xl px-4">
        <h2 className="text-center text-3xl font-bold text-slate-900 dark:text-white">
          {isBn ? "বাজারে যারা আছে — তুলনা" : "What’s out there — compared"}
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          {isBn
            ? "ফেসবুক গ্রুপ বা দালালের কথার ওপর নির্ভর নয় — প্রমাণ ও এনজিও পথ"
            : "Not just Facebook groups or brokers — proof and NGO pathway"}
        </p>
        <motion.div
          className="mt-8 overflow-hidden rounded-2xl border border-slate-200 shadow-xl dark:border-white/10"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 dark:bg-slate-800">
              <tr>
                <th className="p-3 font-semibold">{isBn ? "বিষয়" : "Feature"}</th>
                <th className="p-3 text-slate-600">{isBn ? "ফেসবুক/হোয়াটসঅ্যাপ" : "Social chat"}</th>
                <th className="p-3 text-slate-600">{isBn ? "দালাল/এজেন্ট" : "Broker"}</th>
                <th className="p-3 bg-emerald-50 dark:bg-emerald-950/50">
                  <span className="inline-flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-200">
                    <BrandLogo size={22} /> ProbashiSathi
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r, i) => (
                <tr key={i} className="border-t border-slate-100 dark:border-white/5">
                  <td className="p-3 font-medium">{isBn ? r.labelBn : r.labelEn}</td>
                  <td className="p-3 text-slate-500">{r.fb}</td>
                  <td className="p-3 text-slate-500">{r.agent}</td>
                  <td className="bg-emerald-50/50 p-3 font-semibold text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-300">
                    {r.us}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </div>
    </section>
  );
}