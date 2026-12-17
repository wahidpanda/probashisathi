"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  BellRing,
  Building2,
  CalendarClock,
  Database,
  FileArchive,
  Gauge,
  LayoutDashboard,
  MessageSquareText,
  Scale,
  ScanSearch,
  Search,
  Send,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

type Node = { icon: LucideIcon; bn: string; en: string; outBn: string; outEn: string };
type Flow = {
  id: string;
  icon: LucideIcon;
  bn: string;
  en: string;
  sumBn: string;
  sumEn: string;
  grad: string;
  nodes: Node[];
};

const FLOWS: Flow[] = [
  {
    id: "fair",
    icon: Scale,
    bn: "ন্যায্য খরচ যাচাই",
    en: "Fair-cost check",
    sumBn: "চ্যাটে টাকার কথা বললেই এজেন্ট সরকারি সর্বোচ্চ খরচের সাথে মিলিয়ে সতর্ক করে — সূত্রসহ।",
    sumEn: "Mention a fee in chat and the agent compares it with the government cap — and cites the source.",
    grad: "from-orange-400 to-rose-500",
    nodes: [
      { icon: MessageSquareText, bn: "বার্তা", en: "Message", outBn: "“সৌদি যেতে ৫ লাখ চায়”", outEn: "“Agency wants 5 lakh for Saudi”" },
      { icon: ScanSearch, bn: "AI বুঝে নেয়", en: "AI extracts", outBn: "দেশ: সৌদি · টাকা: ৳৫,০০,০০০", outEn: "Country: Saudi · ৳5,00,000" },
      { icon: Database, bn: "সরকারি তালিকা", en: "Govt. cost table", outBn: "১৫ দেশ · সৌদি সীমা ৳১,৬৫,০০০", outEn: "15 countries · Saudi cap ৳1,65,000" },
      { icon: Gauge, bn: "তুলনা", en: "Compare", outBn: "৩.০ গুণ → অতিরিক্ত", outEn: "3.0× → over the cap" },
      { icon: AlertTriangle, bn: "সতর্কতা + সূত্র", en: "Warning + source", outBn: "চ্যাট / টেলিগ্রামে উত্তর, অভিযোগের পথ", outEn: "Reply on web/Telegram + complaint link" },
    ],
  },
  {
    id: "agency",
    icon: Building2,
    bn: "এজেন্সি যাচাই",
    en: "Agency check",
    sumBn: "RL নম্বর বা নাম দিলে আগের সব অভিযোগ মিলিয়ে ঝুঁকি দেখায়; এনজিও পায় সবচেয়ে বেশি অভিযোগের তালিকা।",
    sumEn: "Enter an RL number or name to see past complaints and a risk level; NGOs see the most-complained agencies.",
    grad: "from-indigo-500 to-blue-700",
    nodes: [
      { icon: Search, bn: "RL বা নাম", en: "RL or name", outBn: "“RL ০৯৮৭” → RL-987", outEn: "“rl 0987” → RL-987" },
      { icon: Database, bn: "অভিযোগ রেকর্ড", en: "Complaint records", outBn: "RL বা নাম মিলিয়ে খোঁজা", outEn: "Matched by licence or name" },
      { icon: Gauge, bn: "ঝুঁকি", en: "Risk level", outBn: "০ রেকর্ড নেই · ১–২ সতর্ক · ৩+ উচ্চ", outEn: "0 none · 1–2 caution · 3+ high" },
      { icon: ShieldCheck, bn: "কর্মীর জন্য", en: "For the worker", outBn: "ঝুঁকি + BMET-এ লাইসেন্স যাচাই", outEn: "Risk + verify licence at BMET" },
      { icon: LayoutDashboard, bn: "এনজিও ড্যাশবোর্ড", en: "NGO dashboard", outBn: "সবচেয়ে বেশি অভিযোগের এজেন্সি", outEn: "Most-complained agencies" },
    ],
  },
  {
    id: "followup",
    icon: BellRing,
    bn: "অভিযোগ ফলো-আপ এজেন্ট",
    en: "Complaint follow-up agent",
    sumBn: "অভিযোগ জমার পর এজেন্ট প্রতিটি ধাপের সময়সীমা নজরে রাখে — কেউ ভুলে গেলে মনে করিয়ে দেয় ও চিঠি লিখে দেয়।",
    sumEn: "After filing, the agent watches every stage's deadline — it reminds whoever is late and drafts the letter.",
    grad: "from-sky-500 to-blue-600",
    nodes: [
      { icon: Send, bn: "অভিযোগ জমা", en: "Complaint filed", outBn: "খসড়া → এনজিও → BMET", outEn: "Draft → NGO → BMET" },
      { icon: Timer, bn: "সময়সীমা", en: "Deadlines", outBn: "খসড়া ৩ · রিভিউ ৭ · জমা ৩ · জবাব ৩০ দিন", outEn: "Draft 3 · review 7 · file 3 · reply 30 days" },
      { icon: CalendarClock, bn: "প্রতিদিন সকাল ৯টা", en: "Daily 9 AM check", outBn: "GitHub Actions ক্রন চালায়", outEn: "Run by a GitHub Actions cron" },
      { icon: BellRing, bn: "টেলিগ্রাম রিমাইন্ডার", en: "Telegram reminder", outBn: "কর্মী ও এনজিও দুজনকেই, ৭ দিন পরপর", outEn: "Worker and NGO, repeats every 7 days" },
      { icon: FileArchive, bn: "AI চিঠি + ZIP", en: "AI letter + ZIP", outBn: "তাগাদা চিঠি ও প্রমাণসহ প্যাক", outEn: "Follow-up letter + evidence pack" },
    ],
  },
];

const NODE_MS = 1500;

function Connector({ state, vertical }: { state: "idle" | "running" | "done"; vertical?: boolean }) {
  const size = vertical ? "h-6 w-1" : "h-1 flex-1";
  const prop = vertical ? "height" : "width";
  return (
    <div className={`relative overflow-hidden rounded-full bg-slate-200 dark:bg-white/10 ${size}`}>
      <motion.div
        className={`absolute left-0 top-0 rounded-full bg-gradient-to-r from-sky-400 to-blue-500 ${vertical ? "w-full" : "h-full"}`}
        initial={false}
        animate={{ [prop]: state === "done" ? "100%" : state === "running" ? ["0%", "100%"] : "0%" }}
        transition={{ duration: state === "running" ? NODE_MS / 1000 : 0.3, ease: "linear" }}
      />
    </div>
  );
}

function FlowNode({ node, state, grad, isBn, index }: { node: Node; state: "idle" | "running" | "done"; grad: string; isBn: boolean; index: number }) {
  const Icon = node.icon;
  const lit = state !== "idle";
  return (
    <div className="flex min-w-0 flex-col items-center text-center md:w-[150px]">
      <motion.span
        className={`relative flex h-14 w-14 items-center justify-center rounded-2xl transition-colors duration-500 ${
          lit ? `bg-gradient-to-br ${grad} text-white shadow-lg` : "bg-white text-slate-400 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-white/10"
        }`}
        animate={state === "running" ? { scale: [1, 1.1, 1] } : { scale: 1 }}
        transition={{ duration: 0.9, repeat: state === "running" ? Infinity : 0 }}
      >
        <Icon className="h-6 w-6" />
        <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white dark:bg-white dark:text-slate-900">
          {index + 1}
        </span>
      </motion.span>
      <p className={`mt-2 text-xs font-bold ${lit ? "text-slate-900 dark:text-white" : "text-slate-500"}`}>{isBn ? node.bn : node.en}</p>
      <motion.p
        className="mt-1.5 rounded-lg bg-sky-50 px-2 py-1 text-[11px] leading-snug text-sky-900 ring-1 ring-sky-100 dark:bg-sky-500/10 dark:text-sky-200 dark:ring-sky-900/50"
        initial={false}
        animate={{ opacity: lit ? 1 : 0.35, y: lit ? 0 : 4 }}
        transition={{ duration: 0.4 }}
      >
        {isBn ? node.outBn : node.outEn}
      </motion.p>
    </div>
  );
}

export function NewFeaturesFlow() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const [tab, setTab] = useState(0);
  const [step, setStep] = useState(0);
  const flow = FLOWS[tab];
  const total = flow.nodes.length;

  useEffect(() => {
    if (!inView) return;
    const id = setTimeout(() => {
      if (step < total + 1) setStep(step + 1);
      else {
        setTab((x) => (x + 1) % FLOWS.length);
        setStep(0);
      }
    }, step === total + 1 ? 2600 : NODE_MS);
    return () => clearTimeout(id);
  }, [step, total, inView]);

  const nodeState = (i: number) => (i < step - 1 ? "done" : i === step - 1 ? "running" : step > total ? "done" : "idle") as "idle" | "running" | "done";
  const linkState = (i: number) => (i < step - 1 ? "done" : i === step - 1 ? "running" : "idle") as "idle" | "running" | "done";

  return (
    <section id="new" className="scroll-mt-20 py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip bg-orange-100 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300">
            {isBn ? "নতুন AI এজেন্ট" : "New AI agents"}
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white md:text-4xl">
            {isBn ? "নতুন ফিচারগুলো কীভাবে কাজ করে" : "How the new features work"}
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            {isBn ? "প্রতিটি ধাপ লাইভ দেখুন — ট্যাব বদলে অন্য ফ্লো দেখুন" : "Watch each step live — switch tabs to see another flow"}
          </p>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {FLOWS.map((f, i) => {
            const Icon = f.icon;
            const active = i === tab;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setTab(i);
                  setStep(0);
                }}
                className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                  active
                    ? `bg-gradient-to-r ${f.grad} text-white shadow-lg`
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-sky-300 dark:bg-slate-900 dark:text-slate-300 dark:ring-white/10"
                }`}
              >
                <Icon className="h-4 w-4" />
                {isBn ? f.bn : f.en}
              </button>
            );
          })}
        </div>

        <div ref={ref} className="card mt-8 p-5 md:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={flow.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
            >
              <p className="mx-auto mb-8 max-w-2xl text-center text-sm leading-relaxed text-slate-700 dark:text-slate-300 md:text-base">
                {isBn ? flow.sumBn : flow.sumEn}
              </p>

              <div className="hidden items-start md:flex">
                {flow.nodes.map((n, i) => (
                  <div key={i} className="contents">
                    <FlowNode node={n} state={nodeState(i)} grad={flow.grad} isBn={isBn} index={i} />
                    {i < total - 1 && (
                      <div className="mt-[26px] flex flex-1 px-1">
                        <Connector state={linkState(i)} />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-col items-center gap-2 md:hidden">
                {flow.nodes.map((n, i) => (
                  <div key={i} className="flex w-full max-w-xs flex-col items-center gap-2">
                    <FlowNode node={n} state={nodeState(i)} grad={flow.grad} isBn={isBn} index={i} />
                    {i < total - 1 && <Connector state={linkState(i)} vertical />}
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
