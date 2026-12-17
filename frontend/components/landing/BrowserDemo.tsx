"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { Paperclip } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

type Scene =
  | { id: string; app: "web"; tab: string; labelBn: string; labelEn: string; userBn: string; userEn: string; botBn: string; botEn: string }
  | { id: string; app: "telegram"; tab: string; labelBn: string; labelEn: string; userBn: string; userEn: string; botBn: string; botEn: string }
  | { id: string; app: "laws"; tab: string; labelBn: string; labelEn: string; lawsBn: { title: string; ref: string }[]; lawsEn: { title: string; ref: string }[] }
  | { id: string; app: "emergency"; tab: string; labelBn: string; labelEn: string }
  | { id: string; app: "evidence"; tab: string; labelBn: string; labelEn: string; botBn: string; botEn: string };

const SCENES: Scene[] = [
  {
    id: "chat-fee",
    app: "web",
    tab: "probashisathi.app/chat",
    labelBn: "চ্যাট — ফি যাচাই",
    labelEn: "Chat — fee check",
    userBn: "এজেন্সি ৫ লাখ চায় — ঠিক?",
    userEn: "Agency wants 5 lakh — is that ok?",
    botBn: "বেআইনি হতে পারে। BMET ফি সীমা অনেক কম। লাইসেন্স নম্বর দিন।\nউৎস: [oem-act-s21-fees]",
    botEn: "Likely illegal. BMET fee cap is lower. Share license no.\nSource: [oem-act-s21-fees]",
  },
  {
    id: "telegram",
    app: "telegram",
    tab: "t.me/ProbashiSathiBot",
    labelBn: "টেলিগ্রাম বট",
    labelEn: "Telegram bot",
    userBn: "আসসালামু আলাইকুম, চুক্তির ছবি পাঠালাম",
    userEn: "Hello, sending contract photo",
    botBn: "ওয়ালাইকুম আসসালাম। ছবি পেয়েছি — চাকরি, মজুরি, ফি যাচাই করছি…",
    botEn: "Received. Checking job, wage, and fees from your photo…",
  },
  {
    id: "laws",
    app: "laws",
    tab: "probashisathi.app/laws",
    labelBn: "আইন ও নিয়ম",
    labelEn: "Laws & rules",
    lawsBn: [
      { title: "নিয়োগ ফি সীমা (ধারা ২১)", ref: "বিদেশে কর্মসংস্থান আইন" },
      { title: "এজেন্সি লাইসেন্স যাচাই", ref: "BMET তালিকা" },
      { title: "প্রবাসী বন্ধু ১৬১৩৫", ref: "সরকারি হেল্পলাইন" },
    ],
    lawsEn: [
      { title: "Recruitment fee limits (§21)", ref: "Overseas Employment Act" },
      { title: "Verify agency license", ref: "BMET register" },
      { title: "Probashi Bandhu 16135", ref: "Official helpline" },
    ],
  },
  {
    id: "checkin",
    app: "web",
    tab: "probashisathi.app/chat",
    labelBn: "সাপ্তাহিক চেক-ইন",
    labelEn: "Weekly check-in",
    userBn: "গত সপ্তাহে মজুরি পাইনি",
    userEn: "Didn't get paid last week",
    botBn: "রেকর্ড করা হলো। পে-স্লিপ বা ব্যাংকের প্রমাণ সংরক্ষণ করুন — পরে অভিযোগে কাজে লাগবে।",
    botEn: "Logged. Save payslips or bank proof — useful for complaints later.",
  },
  {
    id: "emergency",
    app: "emergency",
    tab: "probashisathi.app/emergency",
    labelBn: "জরুরি সহায়তা",
    labelEn: "Emergency",
  },
  {
    id: "evidence",
    app: "evidence",
    tab: "probashisathi.app/evidence",
    labelBn: "প্রমাণ লকার",
    labelEn: "Evidence locker",
    botBn: "চুক্তি ও পেমেন্টের ছবি এনক্রিপ্ট করে সংরক্ষিত।",
    botEn: "Contract and payment photos stored encrypted.",
  },
];

const DURATION_MS = 4800;

function SceneBody({ scene, isBn }: { scene: Scene; isBn: boolean }) {
  if (scene.app === "laws") {
    const list = isBn ? scene.lawsBn : scene.lawsEn;
    return (
      <div className="space-y-2 p-4 min-h-[200px]">
        {list.map((law) => (
          <div key={law.title} className="rounded-xl border border-emerald-200 bg-white p-2 shadow-sm">
            <p className="text-xs font-semibold text-emerald-900">{law.title}</p>
            <p className="text-[10px] text-slate-500">{law.ref}</p>
          </div>
        ))}
      </div>
    );
  }
  if (scene.app === "emergency") {
    return (
      <div className="space-y-2 p-4 min-h-[200px]">
        <button type="button" className="w-full rounded-xl bg-red-600 py-3 text-sm font-bold text-white">
          999 · {isBn ? "জরুরি" : "Emergency"}
        </button>
        <button type="button" className="w-full rounded-xl bg-rose-500 py-3 text-sm font-bold text-white">
          16135 · {isBn ? "প্রবাসী বন্ধু" : "Probashi Bandhu"}
        </button>
        <p className="text-center text-[10px] text-slate-500">
          {isBn ? "এক ট্যাপে কল বা তথ্য" : "One-tap call or info"}
        </p>
      </div>
    );
  }
  if (scene.app === "evidence") {
    return (
      <div className="p-4 min-h-[200px]">
        <div className="rounded-xl border-2 border-dashed border-violet-300 bg-violet-50 p-6 text-center">
          <Paperclip className="mx-auto h-7 w-7 text-violet-500" />
          <p className="mt-2 text-xs font-medium text-violet-900">
            {isBn ? "চুক্তি · রসিদ · চ্যাট স্ক্রিন" : "Contract · receipt · screenshots"}
          </p>
        </div>
        <p className="mt-3 text-xs text-slate-600">{isBn ? scene.botBn : scene.botEn}</p>
      </div>
    );
  }

  const user = isBn ? scene.userBn : scene.userEn;
  const bot = isBn ? scene.botBn : scene.botEn;
  const isTg = scene.app === "telegram";

  return (
    <div className={`space-y-3 p-4 min-h-[200px] ${isTg ? "bg-sky-50/80" : ""}`}>
      {isTg && (
        <p className="text-center text-[10px] font-medium text-sky-700">Telegram</p>
      )}
      <motion.div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-emerald-600 px-3 py-2 text-sm text-white shadow-lg">
        {user}
      </motion.div>
      <motion.div
        className={`max-w-[90%] rounded-2xl rounded-bl-md px-3 py-2 text-sm shadow-md whitespace-pre-line ${
          isTg ? "bg-white text-slate-800 ring-1 ring-sky-100" : "bg-white text-slate-800 ring-1 ring-slate-100"
        }`}
      >
        {bot}
      </motion.div>
    </div>
  );
}

export function BrowserDemo() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const [i, setI] = useState(0);
  const scene = SCENES[i];

  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % SCENES.length), DURATION_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <motion.div
      className="demo-perspective mx-auto w-full max-w-md lg:max-w-none"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.2 }}
    >
      <motion.div
        className="demo-tilt relative rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 p-3 shadow-2xl shadow-emerald-900/30 ring-1 ring-white/10"
        animate={{ rotateY: [-8, -4, -8], rotateX: [6, 4, 6] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      >
        <div className="flex items-center gap-2 rounded-t-xl bg-slate-900/90 px-3 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="ml-2 flex-1 truncate rounded-md bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-400">
            {scene.tab}
          </span>
        </div>
        <div className="overflow-hidden rounded-b-xl bg-gradient-to-b from-slate-50 to-emerald-50/40 dark:from-slate-100 dark:to-emerald-50/30">
          <div className="border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur">
            <p className="font-semibold text-emerald-900">
              {locale === "bn" ? "প্রবাসী সাথী" : "ProbashiSathi"}
            </p>
            <AnimatePresence mode="wait">
              <motion.p
                key={scene.id}
                className="text-xs text-slate-500"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                {isBn ? scene.labelBn : scene.labelEn}
              </motion.p>
            </AnimatePresence>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={scene.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.35 }}>
              <SceneBody scene={scene} isBn={isBn} />
            </motion.div>
          </AnimatePresence>
          <div className="border-t border-slate-200 bg-white/80 px-3 py-2">
            <div className="mb-2 flex justify-center gap-1">
              {SCENES.map((s, idx) => (
                <span
                  key={s.id}
                  className={`h-1.5 rounded-full transition-all ${idx === i ? "w-4 bg-emerald-500" : "w-1.5 bg-slate-300"}`}
                />
              ))}
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-slate-200">
              <motion.div
                className="h-full bg-emerald-500"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: DURATION_MS / 1000, ease: "linear" }}
                key={scene.id}
              />
            </div>
          </div>
        </div>
        <motion.div
          className="pointer-events-none absolute -inset-1 rounded-2xl bg-emerald-500/20 blur-xl"
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
      </motion.div>
    </motion.div>
  );
}