"use client";

import { motion } from "framer-motion";
import { useLocale } from "@/components/LocaleProvider";

type Step = {
  icon: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  ai?: boolean;
};

const STEPS: Step[] = [
  {
    icon: "💬",
    titleBn: "১. আপনি জানান",
    titleEn: "1. You tell us",
    descBn: "বাংলায় লিখুন, কথা বলুন, এজেন্সির কাগজ বা চুক্তির ছবি দিন — যা আপনার সুবিধা।",
    descEn: "Write in Bangla, send a voice note, or upload offer/contract photos — whatever is easier.",
  },
  {
    icon: "🤖",
    titleBn: "২. AI বুঝে নেয়",
    titleEn: "2. AI understands",
    descBn: "কৃত্রিম বুদ্ধিমত্তা (AI) আপনার প্রশ্ন পড়ে বা শুনে বুঝে — ফি, চুক্তি, মজুরি, জরুরি — আপনি কী জানতে চান।",
    descEn: "AI reads or listens, then figures out what you need — fees, contract, wages, emergency help.",
    ai: true,
  },
  {
    icon: "📋",
    titleBn: "৩. নিয়মের সাথে মিলিয়ে দেখে",
    titleEn: "3. Checks the rules",
    descBn: "সরকারি নিয়ম, BMET ফি সীমা, লাইসেন্স — যেটা ভুল বা ঝুঁকিপূর্ণ সেটা চিহ্নিত করে।",
    descEn: "Compares with official rules, BMET fee limits, licenses — and flags what looks wrong or risky.",
    ai: true,
  },
  {
    icon: "✅",
    titleBn: "৪. সহজ ভাষায় জবাব",
    titleEn: "4. Plain-language answer",
    descBn: "ঠিক আছে বা সতর্ক থাকুন — কী করবেন, কোন নম্বরে কল করবেন; প্রয়োজনে আইনের সূত্র দেখায়।",
    descEn: "Clear Bangla guidance — what to do, who to call; law sources when relevant.",
    ai: true,
  },
  {
    icon: "🔒",
    titleBn: "৫. প্রমাণ রাখে",
    titleEn: "5. Keeps your proof",
    descBn: "ছবি, মজুরির হিসাব, সাপ্তাহিক চেক-ইন — পরে বিএমইটি/ওইপি-তে অভিযোগের জন্য সংরক্ষিত থাকে।",
    descEn: "Saves photos, wage notes, weekly check-ins — ready if you file a complaint later.",
  },
  {
    icon: "📝",
    titleBn: "৬. অভিযোগে সাহায্য (চাইলে)",
    titleEn: "6. Complaint help (optional)",
    descBn: "অভিযোগের খসড়া বানায়; একজন মানুষ দেখে অনুমোদনের পর জমা দেওয়ার মতো করে।",
    descEn: "Drafts complaints; a human reviews before you submit anywhere official.",
    ai: true,
  },
];

const AI_NOTE_BN =
  "AI মানে মানুষের বদলি নয় — ২৪ ঘণ্টা বাংলায় প্রশ্ন করা যায়, নিয়ম মিলিয়ে সাহায্য করে। চূড়ান্ত সিদ্ধান্ত ও আইনি কাজ আপনি ও সরকারি অফিস করবেন।";
const AI_NOTE_EN =
  "AI is not a replacement for a lawyer or official officer — it’s a 24/7 Bangla helper that checks rules with you. You and government offices still make final decisions.";

export function SystemArchitectureFlow() {
  const { locale, t } = useLocale();
  const isBn = locale === "bn";

  return (
    <section id="flow" className="relative py-16 md:py-20">
      <div className="mx-auto max-w-3xl px-4">
        <h2 className="text-center text-3xl font-bold text-slate-900 dark:text-white">{t.flowTitle}</h2>
        <p className="mt-2 text-center text-slate-600 dark:text-slate-300">
          {isBn ? "মাত্র কয়েক ধাপ — বাংলায়, সহজ করে" : "Just a few steps — in plain language"}
        </p>

        <ul className="relative mt-10 space-y-0">
          {STEPS.map((step, i) => (
            <motion.li
              key={step.titleBn}
              className="relative flex gap-4 pb-10 last:pb-0"
              initial={{ opacity: 0, x: isBn ? -16 : 16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ delay: i * 0.08, duration: 0.4 }}
            >
              {i < STEPS.length - 1 && (
                <motion.span
                  className="absolute left-7 top-14 bottom-0 w-0.5 bg-gradient-to-b from-emerald-400 to-emerald-200 dark:from-emerald-600 dark:to-emerald-900"
                  initial={{ scaleY: 0 }}
                  whileInView={{ scaleY: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 + 0.2, duration: 0.5 }}
                  style={{ transformOrigin: "top" }}
                  aria-hidden
                />
              )}
              <motion.span
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl shadow-md ${
                  step.ai
                    ? "bg-gradient-to-br from-violet-500 to-emerald-500 ring-2 ring-violet-300/50 dark:ring-violet-500/30"
                    : "bg-white dark:bg-slate-800 ring-1 ring-slate-200 dark:ring-white/10"
                }`}
                whileInView={{ scale: [0.9, 1.05, 1] }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
              >
                {step.icon}
              </motion.span>
              <div className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-slate-800/90">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {isBn ? step.titleBn : step.titleEn}
                  </h3>
                  {step.ai && (
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-violet-800 dark:bg-violet-900/50 dark:text-violet-200">
                      AI
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {isBn ? step.descBn : step.descEn}
                </p>
              </div>
            </motion.li>
          ))}
        </ul>

        <motion.div
          className="mt-8 rounded-2xl border border-amber-200/80 bg-amber-50/90 p-4 text-sm leading-relaxed text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
        >
          <p className="font-semibold">{isBn ? "🤖 AI সংক্ষেপে" : "🤖 AI in short"}</p>
          <p className="mt-1">{isBn ? AI_NOTE_BN : AI_NOTE_EN}</p>
        </motion.div>
      </div>
    </section>
  );
}