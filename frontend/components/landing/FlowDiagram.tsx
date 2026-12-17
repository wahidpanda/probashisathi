"use client";

import { motion } from "framer-motion";
import { useLocale } from "@/components/LocaleProvider";

const stepsBn = [
  { id: 1, title: "অফার / চুক্তি", desc: "ফি, লাইসেন্স, লাল ঝুঁকি যাচাই" },
  { id: 2, title: "চেক-ইন", desc: "মজুরি ও কাজের অবস্থা" },
  { id: 3, title: "প্রমাণ লকার", desc: "এনক্রিপ্টেড ফাইল সেভ" },
  { id: 4, title: "অভিযোগ", desc: "খসড়া + মানব পর্যালোচনা" },
];

const stepsEn = [
  { id: 1, title: "Offer / contract", desc: "Fees, license, red flags" },
  { id: 2, title: "Check-in", desc: "Wages & working conditions" },
  { id: 3, title: "Evidence vault", desc: "Encrypted file storage" },
  { id: 4, title: "Complaint", desc: "Draft + human review" },
];

export function FlowDiagram() {
  const { locale, t } = useLocale();
  const steps = locale === "bn" ? stepsBn : stepsEn;

  return (
    <section id="flow" className="relative py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <motion.h2
          className="text-center text-3xl font-bold tracking-tight text-white md:text-4xl"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          {t.flowTitle}
        </motion.h2>
        <p className="mt-2 text-center text-slate-300">{t.flowSubtitle}</p>

        <div className="relative mt-12">
          <motion.div
            className="absolute left-0 right-0 top-1/2 hidden h-1 -translate-y-1/2 rounded-full bg-emerald-900 md:block"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            style={{ transformOrigin: "left" }}
          />
          <motion.div
            className="absolute left-0 top-0 hidden h-full w-1 rounded-full bg-emerald-800 md:hidden"
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2 }}
            style={{ transformOrigin: "top" }}
          />

          <ul className="grid gap-6 md:grid-cols-4">
            {steps.map((step, idx) => (
              <motion.li
                key={step.id}
                className="relative rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-md"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.15 }}
                whileHover={{ scale: 1.03, borderColor: "rgba(52,211,153,0.4)" }}
              >
                <motion.span
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-lg font-bold text-white shadow-lg shadow-emerald-500/40"
                  animate={{ boxShadow: ["0 0 0 0 rgba(16,185,129,0.5)", "0 0 0 12px rgba(16,185,129,0)", "0 0 0 0 rgba(16,185,129,0)"] }}
                  transition={{ duration: 2, repeat: Infinity, delay: idx * 0.5 }}
                >
                  {step.id}
                </motion.span>
                <h3 className="mt-3 text-lg font-semibold text-white">{step.title}</h3>
                <p className="mt-1 text-sm text-slate-300">{step.desc}</p>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}