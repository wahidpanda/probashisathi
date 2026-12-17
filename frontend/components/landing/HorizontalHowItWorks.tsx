"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { BadgeCheck, BellRing, FileWarning, FolderLock, MessagesSquare, Scale, ShieldCheck, UserPlus } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

type Step = {
  icon: LucideIcon;
  bn: string;
  en: string;
  descBn: string;
  descEn: string;
  detailBn: string;
  detailEn: string;
  isNew?: boolean;
};

const STEPS: Step[] = [
  {
    icon: UserPlus,
    bn: "লগইন + এনজিও",
    en: "Sign up + NGO",
    descBn: "ইমেইল কোড, এনজিও বাছাই",
    descEn: "Email code, pick NGO",
    detailBn: "ইমেইলে ৬ অঙ্কের কোড দিয়ে লগইন। আপনার পছন্দের এনজিও (WARBE, BRAC ইত্যাদি) বেছে নিন — তারাই আপনার কেস দেখবে।",
    detailEn: "Log in with a 6-digit email code and choose your NGO (WARBE, BRAC…). That NGO sees and acts on your case.",
  },
  {
    icon: ShieldCheck,
    bn: "খরচ ও এজেন্সি যাচাই",
    en: "Cost + agency check",
    descBn: "সরকারি সীমা, অভিযোগ রেকর্ড",
    descEn: "Govt. cap, complaint record",
    detailBn:
      "টাকা দেওয়ার আগে দেশ অনুযায়ী সরকারি সর্বোচ্চ খরচ দেখুন (সূত্রসহ)। এজেন্সির RL নম্বর দিলে আগের অভিযোগ ও ঝুঁকি দেখায়।",
    detailEn:
      "Before paying, see the government's maximum cost for your country (with sources). Enter the agency's RL number to see past complaints and risk.",
    isNew: true,
  },
  {
    icon: MessagesSquare,
    bn: "চ্যাট / টেলিগ্রাম",
    en: "Chat / Telegram",
    descBn: "বাংলায় প্রশ্ন, ছবি",
    descEn: "Ask in Bangla, send photos",
    detailBn: "ওয়েব বা টেলিগ্রাম বটে বাংলায় লিখুন বা ছবি পাঠান। দুই জায়গার চ্যাট ইতিহাস একই থাকে।",
    detailEn: "Write in Bangla or send photos on web or the Telegram bot. History stays in sync across both.",
  },
  {
    icon: Scale,
    bn: "AI + আইন যাচাই",
    en: "AI checks the law",
    descBn: "BMET / OEP ধারা মিলিয়ে",
    descEn: "Matched to BMET / OEP",
    detailBn: "AI সরকারি আইন ও BMET নিয়মের সাথে মিলিয়ে উত্তর দেয় — প্রতিটি উত্তরে সূত্র (ধারা) দেখায়।",
    detailEn: "The AI answers against official law and BMET rules, citing the exact section every time.",
  },
  {
    icon: FolderLock,
    bn: "প্রমাণ সংরক্ষণ",
    en: "Save evidence",
    descBn: "এনক্রিপ্টেড ভল্ট",
    descEn: "Encrypted vault",
    detailBn: "চুক্তি, রসিদ, স্ক্রিনশট এনক্রিপ্ট হয়ে সংরক্ষিত — দালাল মুছে দিতে পারবে না, পরে অভিযোগে লাগবে।",
    detailEn: "Contracts, receipts and screenshots are stored encrypted — ready when you file a complaint.",
  },
  {
    icon: FileWarning,
    bn: "অভিযোগ খসড়া",
    en: "Draft complaint",
    descBn: "রেডি টেমপ্লেট",
    descEn: "Ready templates",
    detailBn: "অতিরিক্ত ফি, বকেয়া মজুরি, পাসপোর্ট আটক — রেডি টেমপ্লেটে খসড়া লিখে প্রমাণ জুড়ে এনজিওতে পাঠান।",
    detailEn: "Use templates for excess fees, unpaid wages or passport seizure; attach proof and send to your NGO.",
  },
  {
    icon: BadgeCheck,
    bn: "এনজিও অ্যাকশন",
    en: "NGO takes action",
    descBn: "অনুমোদন → জমা",
    descEn: "Approve → submit",
    detailBn: "এনজিও রিভিউ করে অনুমোদন দেয় ও BMET/OEP-তে জমা দেয়। আপনি স্ট্যাটাস লাইভ দেখতে পান।",
    detailEn: "Your NGO reviews, approves and submits to BMET/OEP. You follow the status live.",
  },
  {
    icon: BellRing,
    bn: "ফলো-আপ এজেন্ট",
    en: "Follow-up agent",
    descBn: "সময়সীমা, রিমাইন্ডার, চিঠি",
    descEn: "Deadlines, reminders, letters",
    detailBn:
      "প্রতিদিন সকালে এজেন্ট প্রতিটি অভিযোগের সময়সীমা দেখে। দেরি হলে টেলিগ্রামে আপনাকে ও এনজিওকে জানায়, AI দিয়ে ফলো-আপ চিঠি আর প্রমাণসহ ZIP প্যাক বানায়।",
    detailEn:
      "Every morning the agent checks each complaint's deadline. When one slips it alerts you and your NGO on Telegram and drafts an AI follow-up letter plus a ZIP evidence pack.",
    isNew: true,
  },
];

const STEP_MS = 2600;

function Node({ step, index, active, onSelect }: { step: Step; index: number; active: number; onSelect: (i: number) => void }) {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const Icon = step.icon;
  const done = index < active;
  const current = index === active;
  return (
    <button
      type="button"
      onClick={() => onSelect(index)}
      className="group relative flex w-full min-w-0 flex-col items-center text-center"
    >
      <motion.span
        className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border-2 transition-colors duration-500 md:h-16 md:w-16 ${
          current
            ? "border-sky-500 bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-xl shadow-sky-500/40"
            : done
              ? "border-sky-400 bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300"
              : "border-slate-200 bg-white text-slate-400 dark:border-white/10 dark:bg-slate-900"
        }`}
        animate={current ? { scale: [1, 1.08, 1] } : { scale: 1 }}
        transition={{ duration: 1.2, repeat: current ? Infinity : 0 }}
      >
        <Icon className="h-5 w-5 md:h-7 md:w-7" />
        {current && (
          <motion.span
            className="absolute inset-0 rounded-2xl border-2 border-sky-400"
            initial={{ opacity: 0.8, scale: 1 }}
            animate={{ opacity: 0, scale: 1.5 }}
            transition={{ duration: 1.4, repeat: Infinity }}
          />
        )}
        <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white dark:bg-white dark:text-slate-900">
          {index + 1}
        </span>
        {step.isNew && (
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-orange-500 px-1.5 py-px text-[8.5px] font-extrabold uppercase text-white shadow">
            {isBn ? "নতুন" : "New"}
          </span>
        )}
      </motion.span>
      <span
        className={`mt-3 line-clamp-2 text-[10.5px] font-bold leading-tight md:text-sm ${
          current ? "text-sky-700 dark:text-sky-300" : "text-slate-800 dark:text-slate-200"
        }`}
      >
        {isBn ? step.bn : step.en}
      </span>
      <span className="mt-0.5 hidden text-[11px] leading-snug text-slate-500 md:block">{isBn ? step.descBn : step.descEn}</span>
    </button>
  );
}

function Connector({ filled, running }: { filled: boolean; running: boolean }) {
  return (
    <div className="relative mt-6 h-1 min-w-[12px] flex-1 overflow-hidden rounded-full bg-slate-200 md:mt-8 dark:bg-white/10">
      <motion.div
        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-sky-500 to-blue-400"
        initial={false}
        animate={{ width: filled ? "100%" : running ? ["0%", "100%"] : "0%" }}
        transition={{ duration: running ? STEP_MS / 1000 : 0.4, ease: "linear" }}
      />
      {running && (
        <motion.span
          className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-white shadow-[0_0_10px_3px_rgba(14,165,233,0.8)]"
          initial={{ left: "0%" }}
          animate={{ left: "100%" }}
          transition={{ duration: STEP_MS / 1000, ease: "linear" }}
        />
      )}
    </div>
  );
}

function FlowRow({ from, to, active, onSelect }: { from: number; to: number; active: number; onSelect: (i: number) => void }) {
  const items = STEPS.slice(from, to);
  return (
    <div className="flex items-start">
      {items.map((step, k) => {
        const i = from + k;
        return (
          <div key={i} className="contents">
            <div className="w-[66px] shrink-0 sm:w-[100px] lg:w-[108px]">
              <Node step={step} index={i} active={active} onSelect={onSelect} />
            </div>
            {k < items.length - 1 && <Connector filled={active > i} running={active === i} />}
          </div>
        );
      })}
    </div>
  );
}

export function HorizontalHowItWorks() {
  const { locale, t } = useLocale();
  const isBn = locale === "bn";
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setTimeout(() => setActive((a) => (a + 1) % STEPS.length), STEP_MS);
    return () => clearTimeout(id);
  }, [active, paused]);

  useEffect(() => {
    if (!paused) return;
    const id = setTimeout(() => setPaused(false), 8000);
    return () => clearTimeout(id);
  }, [paused, active]);

  const select = (i: number) => {
    setActive(i);
    setPaused(true);
  };
  const step = STEPS[active];
  const Icon = step.icon;

  return (
    <section id="flow" className="scroll-mt-20 py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip bg-sky-100 text-sky-800 dark:bg-sky-500/10 dark:text-sky-300">
            {isBn ? "৮ ধাপে সুরক্ষা" : "Protection in 8 steps"}
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white md:text-4xl">
            {t.flowTitle}
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            {isBn
              ? "টাকা দেওয়ার আগের যাচাই থেকে অভিযোগের ফলো-আপ পর্যন্ত — প্রতিটি ধাপ একে অপরের সাথে যুক্ত"
              : "From checking before you pay to following up your complaint — every step connected"}
          </p>
        </div>

        <div className="card mt-12 p-5 md:p-8">
          <div className="hidden lg:block">
            <FlowRow from={0} to={8} active={active} onSelect={select} />
          </div>
          <div className="space-y-7 lg:hidden">
            <FlowRow from={0} to={4} active={active} onSelect={select} />
            <FlowRow from={4} to={8} active={active} onSelect={select} />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
              className="mt-8 flex items-start gap-4 rounded-2xl border border-sky-100 bg-gradient-to-r from-sky-50 to-blue-50/50 p-4 dark:border-sky-900/50 dark:from-sky-500/10 dark:to-transparent md:p-5"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white shadow-md">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                  {isBn ? `ধাপ ${active + 1}` : `Step ${active + 1}`} · {isBn ? step.bn : step.en}
                  {step.isNew && (
                    <span className="ml-2 rounded-full bg-orange-500 px-1.5 py-0.5 text-[9px] text-white">{isBn ? "নতুন" : "New"}</span>
                  )}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300 md:text-base">
                  {isBn ? step.detailBn : step.detailEn}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
