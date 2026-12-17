"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  BadgeCheck,
  BatteryFull,
  Bell,
  Building2,
  Check,
  Clock,
  FileArchive,
  FileText,
  FileWarning,
  Lock,
  MapPin,
  Paperclip,
  Pause,
  Phone,
  Play,
  Search,
  Send,
  ShieldCheck,
  Signal,
  Siren,
  Sparkles,
  Wifi,
} from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { BrandLogo } from "@/components/BrandLogo";

type Ctx = { t: number; isBn: boolean };

type Scene = {
  id: string;
  icon: LucideIcon;
  bn: string;
  en: string;
  appBn: string;
  appEn: string;
  ms: number;
  chips: [string, string][];
  render: (c: Ctx) => ReactNode;
  isNew?: boolean;
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const progress = (t: number, start: number, dur: number) => clamp((t - start) / dur);

function typed(text: string, t: number, start: number, perChar = 45) {
  const chars = Array.from(text);
  return chars.slice(0, Math.max(0, Math.floor((t - start) / perChar))).join("");
}

function Appear({ show, children, className = "", from = 10 }: { show: boolean; children: ReactNode; className?: string; from?: number }) {
  if (!show) return null;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: from, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
    >
      {children}
    </motion.div>
  );
}

function Caret() {
  return <span className="ml-0.5 inline-block h-3.5 w-[2px] animate-pulse bg-sky-500 align-middle" />;
}

function TypingDots() {
  return (
    <div className="flex w-14 items-center justify-center gap-1 rounded-2xl rounded-bl-md bg-white px-3 py-2.5 shadow-sm">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-slate-400"
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.12 }}
        />
      ))}
    </div>
  );
}

function Tap({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <motion.span
      className="pointer-events-none absolute inset-0 m-auto h-8 w-8 rounded-full bg-white/70"
      initial={{ scale: 0.3, opacity: 0.9 }}
      animate={{ scale: 2.4, opacity: 0 }}
      transition={{ duration: 0.6 }}
    />
  );
}

/* ---------------- scenes ---------------- */

function FeeScene({ t, isBn }: Ctx) {
  const msg = isBn ? "সৌদি যেতে এজেন্সি ৫ লাখ টাকা চায়, ঠিক আছে?" : "Agency wants 5 lakh for Saudi, is that ok?";
  const sent = t >= 2300;
  const bars = progress(t, 3500, 900);
  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-2.5 pt-2">
        <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-white px-3 py-2 text-[11px] text-slate-600 shadow-sm">
          {isBn ? "আসসালামু আলাইকুম! বিদেশ যাওয়ার খরচ বা চুক্তি নিয়ে জিজ্ঞেস করুন।" : "Hi! Ask me about migration cost or your contract."}
        </div>
        <Appear show={sent} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-gradient-to-br from-sky-500 to-blue-600 px-3 py-2 text-[11.5px] font-medium text-white shadow">
          {msg}
        </Appear>
        {t >= 2500 && t < 3400 && <TypingDots />}
        <Appear show={t >= 3400} className="overflow-hidden rounded-2xl rounded-bl-md bg-white shadow-md ring-1 ring-rose-100">
          <div className="flex items-center gap-1.5 bg-gradient-to-r from-rose-500 to-orange-500 px-3 py-1.5 text-[11px] font-bold text-white">
            <AlertTriangle className="h-3.5 w-3.5" />
            {isBn ? "সরকারি সীমার ৩ গুণ বেশি!" : "3× the government cap!"}
          </div>
          <div className="space-y-2 px-3 py-2.5 text-[10.5px]">
            <div>
              <div className="flex justify-between font-semibold text-slate-600">
                <span>{isBn ? "সরকারি সর্বোচ্চ" : "Govt. max"}</span>
                <span className="text-sky-700">৳১,৬৫,০০০</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-gradient-to-r from-sky-400 to-sky-600" style={{ width: `${33 * bars}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-semibold text-slate-600">
                <span>{isBn ? "এজেন্সি চাইছে" : "Agency asks"}</span>
                <span className="text-rose-600">৳৫,০০,০০০</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-gradient-to-r from-orange-400 to-rose-500" style={{ width: `${100 * bars}%` }} />
              </div>
            </div>
            <Appear show={t >= 4600} className="rounded-lg bg-rose-50 px-2 py-1.5 font-bold text-rose-700">
              {isBn ? "বাড়তি ৳৩,৩৫,০০০ — রসিদ ছাড়া টাকা দেবেন না" : "৳3,35,000 extra — never pay without a receipt"}
            </Appear>
            <Appear show={t >= 5400} className="flex items-center gap-1 text-[9.5px] text-slate-500">
              <ShieldCheck className="h-3 w-3 text-sky-600" />
              {isBn ? "সূত্র: প্রবাসী কল্যাণ মন্ত্রণালয় (২০১৬), বাংলাদেশ ব্যাংক ২০১৯" : "Source: MoEWOE order (2016), Bangladesh Bank 2019"}
            </Appear>
          </div>
        </Appear>
        <Appear show={t >= 6200} className="flex gap-1.5">
          <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[10px] font-bold text-sky-700">{isBn ? "এজেন্সি যাচাই" : "Check agency"}</span>
          <span className="rounded-full bg-rose-100 px-2.5 py-1 text-[10px] font-bold text-rose-700">{isBn ? "অভিযোগ করুন" : "File complaint"}</span>
        </Appear>
      </div>
      <div className="mb-2 flex items-center gap-2 rounded-full bg-white px-3 py-2 shadow-sm ring-1 ring-slate-100">
        <span className="min-h-[16px] flex-1 truncate text-[11px] text-slate-700">
          {sent ? <span className="text-slate-400">{isBn ? "বার্তা লিখুন…" : "Message…"}</span> : <>{typed(msg, t, 300, 42)}<Caret /></>}
        </span>
        <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-sky-500 text-white">
          <Send className="h-3.5 w-3.5" />
          <Tap show={t >= 2150 && t < 2800} />
        </span>
      </div>
    </div>
  );
}

function AgencyScene({ t, isBn }: Ctx) {
  const rows: [string, string, number][] = [
    [isBn ? "মোট অভিযোগ" : "Total complaints", isBn ? "৭" : "7", 3000],
    [isBn ? "অতিরিক্ত ফি" : "Excess fees", isBn ? "৫" : "5", 3400],
    [isBn ? "পাসপোর্ট আটক" : "Passport seized", isBn ? "২" : "2", 3800],
  ];
  return (
    <div className="space-y-3 pt-2">
      <p className="text-[11px] font-semibold text-slate-500">{isBn ? "RL নম্বর বা এজেন্সির নাম" : "RL number or agency name"}</p>
      <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 shadow-sm ring-2 ring-sky-200">
        <Search className="h-3.5 w-3.5 text-sky-500" />
        <span className="flex-1 text-[12px] font-semibold text-slate-800">
          {typed("RL-0987", t, 300, 120)}
          {t < 1500 && <Caret />}
        </span>
      </div>
      {t >= 1600 && t < 2800 && (
        <div className="space-y-1.5 rounded-xl bg-white p-3 shadow-sm">
          <p className="text-[10.5px] font-semibold text-slate-500">{isBn ? "অভিযোগ ডাটাবেস খুঁজছি…" : "Searching complaint records…"}</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <motion.div className="h-full w-1/3 rounded-full bg-sky-500" animate={{ x: ["-100%", "300%"] }} transition={{ duration: 0.9, repeat: Infinity }} />
          </div>
        </div>
      )}
      <Appear show={t >= 2800} className="overflow-hidden rounded-2xl bg-white shadow-md">
        <div className="flex items-center gap-2.5 border-b border-slate-100 p-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <Building2 className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-bold text-slate-900">{isBn ? "উদাহরণ ওভারসিজ লিঃ" : "Example Overseas Ltd"}</p>
            <p className="text-[10px] text-slate-500">RL-0987</p>
          </div>
          <motion.span
            className="rounded-full bg-rose-500 px-2 py-0.5 text-[9.5px] font-bold text-white"
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          >
            {isBn ? "উচ্চ ঝুঁকি" : "High risk"}
          </motion.span>
        </div>
        <div className="divide-y divide-slate-100">
          {rows.map(([l, v, at]) => (
            <Appear key={l} show={t >= at} from={4} className="flex items-center justify-between px-3 py-2 text-[11px]">
              <span className="text-slate-600">{l}</span>
              <span className="font-extrabold text-rose-600">{v}</span>
            </Appear>
          ))}
        </div>
      </Appear>
      <Appear show={t >= 4600} className="rounded-xl bg-sky-50 p-2.5 text-[10.5px] leading-relaxed text-sky-900 ring-1 ring-sky-100">
        {isBn
          ? "টাকা দেওয়ার আগে BMET-এ লাইসেন্স মিলিয়ে নিন। সন্দেহ হলে আপনার এনজিওকে জানান।"
          : "Verify the licence with BMET before paying. Tell your NGO if in doubt."}
      </Appear>
    </div>
  );
}

function ComplaintScene({ t, isBn }: Ctx) {
  const templates = isBn ? ["অতিরিক্ত ফি", "বকেয়া মজুরি", "পাসপোর্ট আটক"] : ["Excess fee", "Unpaid wages", "Passport seized"];
  const sent = t >= 4300;
  return (
    <div className="space-y-2.5 pt-2">
      <div className="flex flex-wrap gap-1.5">
        {templates.map((x, i) => (
          <span
            key={x}
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors duration-300 ${
              i === 0 && t >= 600 ? "bg-orange-500 text-white shadow" : "bg-white text-slate-600 ring-1 ring-slate-200"
            }`}
          >
            {x}
          </span>
        ))}
      </div>
      <Appear show={t >= 1000} className="space-y-2 rounded-2xl bg-white p-3 shadow-sm">
        <div>
          <p className="text-[9.5px] font-bold uppercase text-slate-400">{isBn ? "এজেন্সি" : "Agency"}</p>
          <p className="text-[11.5px] font-semibold text-slate-800">{typed(isBn ? "উদাহরণ ওভারসিজ · RL-0987" : "Example Overseas · RL-0987", t, 1100, 30)}</p>
        </div>
        <div>
          <p className="text-[9.5px] font-bold uppercase text-slate-400">{isBn ? "দাবি" : "Claim"}</p>
          <p className="text-[11.5px] font-semibold text-slate-800">{typed(isBn ? "বাড়তি ৳৩,৩৫,০০০ ফেরত" : "Refund ৳3,35,000 excess", t, 1900, 35)}</p>
        </div>
      </Appear>
      <Appear show={t >= 2700} className="space-y-1.5">
        {[
          [FileText, isBn ? "চুক্তিপত্র.pdf" : "contract.pdf"],
          [Paperclip, isBn ? "টাকার রসিদ.jpg" : "receipt.jpg"],
        ].map(([Icon, name], i) => {
          const I = Icon as LucideIcon;
          return (
            <Appear key={i} show={t >= 2700 + i * 400} from={4} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[11px] shadow-sm">
              <I className="h-3.5 w-3.5 text-violet-500" />
              <span className="flex-1 font-medium text-slate-700">{name as string}</span>
              <Lock className="h-3 w-3 text-sky-600" />
            </Appear>
          );
        })}
      </Appear>
      <motion.button
        type="button"
        tabIndex={-1}
        className={`relative flex w-full items-center justify-center gap-1.5 overflow-hidden rounded-xl py-2.5 text-[12px] font-bold text-white shadow-md ${
          sent ? "bg-sky-600" : "bg-gradient-to-r from-orange-500 to-rose-500"
        }`}
        animate={t >= 3800 && t < 4200 ? { scale: 0.95 } : { scale: 1 }}
      >
        {sent ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />}
        {sent ? (isBn ? "WARBE এনজিওতে পাঠানো হয়েছে" : "Sent to WARBE NGO") : isBn ? "এনজিওতে পাঠান" : "Send to NGO"}
        <Tap show={t >= 3800 && t < 4400} />
      </motion.button>
      <Appear show={t >= 5000} className="flex items-center gap-1.5 text-[10px] text-slate-500">
        <Clock className="h-3 w-3 text-sky-600" />
        {isBn ? "ফলো-আপ এজেন্ট এখন সময়সীমা নজরে রাখবে" : "The follow-up agent now watches the deadline"}
      </Appear>
    </div>
  );
}

function StatusScene({ t, isBn }: Ctx) {
  const steps: [string, string, number][] = [
    [isBn ? "খসড়া জমা" : "Draft filed", isBn ? "১২ মে" : "12 May", 0],
    [isBn ? "এনজিও রিভিউ" : "NGO review", isBn ? "১৩ মে" : "13 May", 1200],
    [isBn ? "অনুমোদিত" : "Approved", isBn ? "১৫ মে" : "15 May", 2500],
    [isBn ? "BMET-এ জমা" : "Submitted to BMET", isBn ? "১৬ মে" : "16 May", 3800],
  ];
  return (
    <div className="space-y-3 pt-2">
      <div className="rounded-2xl bg-white p-3 shadow-sm">
        <p className="text-[10px] font-bold uppercase text-slate-400">{isBn ? "অভিযোগ #PS-1042" : "Complaint #PS-1042"}</p>
        <p className="text-[12px] font-bold text-slate-900">{isBn ? "অতিরিক্ত ফি · উদাহরণ ওভারসিজ" : "Excess fee · Example Overseas"}</p>
      </div>
      <div className="relative rounded-2xl bg-white p-3 shadow-sm">
        <div className="absolute bottom-6 left-[25px] top-6 w-0.5 bg-slate-100" />
        <div
          className="absolute left-[25px] top-6 w-0.5 bg-sky-500 transition-all duration-700"
          style={{ height: `${Math.min(3, steps.filter((s) => t >= s[2]).length - 1) * 33}%` }}
        />
        <div className="space-y-3.5">
          {steps.map(([l, d, at]) => {
            const done = t >= at;
            return (
              <div key={l} className="relative flex items-center gap-3">
                <motion.span
                  className={`z-10 flex h-6 w-6 items-center justify-center rounded-full ${done ? "bg-sky-500 text-white" : "bg-slate-100 text-slate-300"}`}
                  animate={done ? { scale: [0.6, 1.15, 1] } : { scale: 1 }}
                  transition={{ duration: 0.4 }}
                >
                  <Check className="h-3.5 w-3.5" />
                </motion.span>
                <span className={`flex-1 text-[11.5px] font-semibold ${done ? "text-slate-800" : "text-slate-400"}`}>{l}</span>
                <span className="text-[10px] text-slate-400">{done ? d : "—"}</span>
              </div>
            );
          })}
        </div>
      </div>
      <Appear show={t >= 4700} className="flex gap-2 rounded-2xl bg-sky-50 p-2.5 ring-1 ring-sky-100">
        <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
        <p className="text-[10.5px] leading-relaxed text-sky-900">
          <b>WARBE:</b> {isBn ? "আপনার কেস BMET-এ জমা দিয়েছি। রেফারেন্স BM-2291।" : "We filed your case with BMET. Reference BM-2291."}
        </p>
      </Appear>
    </div>
  );
}

function FollowupScene({ t, isBn }: Ctx) {
  const left = Math.round(30 * (1 - progress(t, 300, 1700)));
  const overdue = t >= 2100;
  const bn = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
  const letter = isBn
    ? "বরাবর, মহাপরিচালক, BMET। গত ১৬ মে জমা দেওয়া অভিযোগ BM-2291-এর ৩০ দিন পেরিয়ে গেছে…"
    : "To the Director General, BMET. Complaint BM-2291 filed on 16 May has passed 30 days…";
  return (
    <div className="relative h-full space-y-2.5 pt-2">
      <motion.div
        className={`rounded-2xl p-3 shadow-sm ${overdue ? "bg-rose-50 ring-1 ring-rose-200" : "bg-white"}`}
        animate={overdue ? { x: [0, -4, 4, -3, 3, 0] } : {}}
        transition={{ duration: 0.4 }}
      >
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-bold uppercase text-slate-400">{isBn ? "কর্তৃপক্ষের উত্তর" : "Authority response"}</p>
          <Clock className={`h-3.5 w-3.5 ${overdue ? "text-rose-500" : "text-sky-500"}`} />
        </div>
        <p className={`mt-1 text-[20px] font-extrabold ${overdue ? "text-rose-600" : "text-slate-900"}`}>
          {overdue ? (isBn ? "৩ দিন দেরি" : "3 days overdue") : isBn ? `${bn(left)} দিন বাকি` : `${left} days left`}
        </p>
        <div className="mt-2 h-1.5 rounded-full bg-slate-100">
          <div
            className={`h-1.5 rounded-full ${overdue ? "bg-rose-500" : "bg-sky-500"}`}
            style={{ width: `${overdue ? 100 : 100 * progress(t, 300, 1700)}%` }}
          />
        </div>
      </motion.div>

      {t >= 2700 && (
        <motion.div
          className="absolute inset-x-0 -top-[52px] z-20 flex gap-2.5 rounded-[18px] bg-white/85 p-2.5 shadow-xl ring-1 ring-black/5 backdrop-blur-md"
          initial={{ y: -70, opacity: 0 }}
          animate={t < 4300 ? { y: 0, opacity: 1 } : { y: -70, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#229ED9] text-white">
            <Send className="h-4 w-4 -rotate-12" />
          </span>
          <div className="min-w-0">
            <p className="flex justify-between text-[10.5px] font-bold text-slate-900">
              <span>{isBn ? "প্রবাসী সাথী বট" : "ProbashiSathi bot"}</span>
              <span className="font-normal text-slate-400">{isBn ? "এখন" : "now"}</span>
            </p>
            <p className="text-[10.5px] leading-snug text-slate-600">
              {isBn ? "৩০ দিনে উত্তর আসেনি। ফলো-আপ চিঠি তৈরি করব?" : "No reply in 30 days. Draft a follow-up letter?"}
            </p>
          </div>
        </motion.div>
      )}

      <Appear show={t >= 3300} className="flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-[10.5px] font-semibold text-amber-800 ring-1 ring-amber-100">
        <Bell className="h-3.5 w-3.5" />
        {isBn ? "আপনি ও এনজিও দুজনকেই জানানো হয়েছে" : "You and your NGO were both alerted"}
      </Appear>
      <Appear show={t >= 4400} className="rounded-2xl bg-white p-3 shadow-md">
        <p className="flex items-center gap-1.5 text-[10.5px] font-bold text-violet-700">
          <Sparkles className="h-3.5 w-3.5" />
          {isBn ? "AI ফলো-আপ চিঠি" : "AI follow-up letter"}
        </p>
        <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-700">
          {typed(letter, t, 4600, 28)}
          {t < 6800 && <Caret />}
        </p>
      </Appear>
      <Appear show={t >= 6900} className="flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-[11px] font-bold text-white">
        <FileArchive className="h-4 w-4 text-sky-300" />
        <span className="flex-1">{isBn ? "অভিযোগ-প্যাক.zip" : "complaint-pack.zip"}</span>
        <span className="text-[9.5px] font-medium text-slate-300">{isBn ? "চিঠি + প্রমাণ" : "letter + proof"}</span>
      </Appear>
    </div>
  );
}

function EmergencyScene({ t, isBn }: Ctx) {
  const rows: [string, string, string, number][] = [
    ["999", isBn ? "জাতীয় জরুরি সেবা" : "National emergency", "bg-rose-500", 1000],
    ["16135", isBn ? "প্রবাসী বন্ধু কল সেন্টার" : "Probashi Bondhu helpline", "bg-sky-500", 1300],
    [isBn ? "দূতাবাস" : "Embassy", isBn ? "রিয়াদ শ্রম উইং" : "Riyadh labour wing", "bg-indigo-500", 1600],
  ];
  const calling = t >= 3000;
  return (
    <div className="relative h-full space-y-3 pt-2">
      <div className="flex flex-col items-center py-2">
        <div className="relative flex h-24 w-24 items-center justify-center">
          {[0, 1].map((i) => (
            <motion.span
              key={i}
              className="absolute inset-0 rounded-full bg-rose-500/30"
              animate={{ scale: [1, 1.6], opacity: [0.6, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.8 }}
            />
          ))}
          <span className="relative flex h-20 w-20 flex-col items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-xl shadow-rose-500/40">
            <Siren className="h-7 w-7" />
            <span className="text-[11px] font-extrabold">SOS</span>
          </span>
        </div>
      </div>
      {rows.map(([n, l, c, at], i) => (
        <Appear
          key={n}
          show={t >= at}
          from={6}
          className={`flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 shadow-sm transition ${calling && i === 1 ? "ring-2 ring-sky-400" : ""}`}
        >
          <span className={`flex h-7 w-7 items-center justify-center rounded-lg text-white ${c}`}>
            <Phone className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-extrabold text-slate-900">{n}</p>
            <p className="truncate text-[10px] text-slate-500">{l}</p>
          </div>
        </Appear>
      ))}
      <Appear show={t >= 2200} className="flex items-center gap-1.5 text-[10px] text-slate-500">
        <MapPin className="h-3 w-3 text-rose-500" />
        {isBn ? "লোকেশন এনজিওকে পাঠানো হয়েছে" : "Location shared with your NGO"}
      </Appear>
      {calling && (
        <motion.div
          className="absolute inset-x-0 bottom-2 flex items-center gap-3 rounded-2xl bg-slate-900/95 p-3 text-white shadow-2xl"
          initial={{ y: 60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-500">
            <Phone className="h-4 w-4" />
          </span>
          <div className="flex-1">
            <p className="text-[12px] font-bold">{isBn ? "কল হচ্ছে ১৬১৩৫…" : "Calling 16135…"}</p>
            <p className="text-[10px] text-slate-400">{isBn ? "প্রবাসী বন্ধু · বিনামূল্যে" : "Probashi Bondhu · free"}</p>
          </div>
          <motion.span className="h-2 w-2 rounded-full bg-sky-400" animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1, repeat: Infinity }} />
        </motion.div>
      )}
    </div>
  );
}

export const SCENES: Scene[] = [
  {
    id: "fee",
    icon: AlertTriangle,
    bn: "ন্যায্য খরচ যাচাই",
    en: "Fair-cost check",
    appBn: "AI চ্যাট",
    appEn: "AI chat",
    ms: 7600,
    isNew: true,
    chips: [
      ["৩ গুণ বেশি!", "3× over cap!"],
      ["সরকারি সূত্রসহ", "Govt. source cited"],
    ],
    render: (c) => <FeeScene {...c} />,
  },
  {
    id: "agency",
    icon: Building2,
    bn: "এজেন্সি যাচাই",
    en: "Agency check",
    appBn: "যাচাই",
    appEn: "Check",
    ms: 6400,
    isNew: true,
    chips: [
      ["৭টি অভিযোগ", "7 complaints"],
      ["RL নম্বর মিলিয়ে", "Matched by RL no."],
    ],
    render: (c) => <AgencyScene {...c} />,
  },
  {
    id: "complaint",
    icon: FileWarning,
    bn: "অভিযোগ পাঠানো",
    en: "File a complaint",
    appBn: "অভিযোগ",
    appEn: "Complaint",
    ms: 6400,
    chips: [
      ["এনক্রিপ্টেড প্রমাণ", "Encrypted proof"],
      ["রেডি টেমপ্লেট", "Ready templates"],
    ],
    render: (c) => <ComplaintScene {...c} />,
  },
  {
    id: "status",
    icon: BadgeCheck,
    bn: "এনজিও অ্যাকশন",
    en: "NGO action",
    appBn: "স্ট্যাটাস",
    appEn: "Status",
    ms: 6200,
    chips: [
      ["লাইভ স্ট্যাটাস", "Live status"],
      ["BMET-এ জমা", "Filed with BMET"],
    ],
    render: (c) => <StatusScene {...c} />,
  },
  {
    id: "followup",
    icon: Clock,
    bn: "ফলো-আপ এজেন্ট",
    en: "Follow-up agent",
    appBn: "ফলো-আপ",
    appEn: "Follow-up",
    ms: 8400,
    isNew: true,
    chips: [
      ["টেলিগ্রাম রিমাইন্ডার", "Telegram reminder"],
      ["AI চিঠি + ZIP", "AI letter + ZIP"],
    ],
    render: (c) => <FollowupScene {...c} />,
  },
  {
    id: "emergency",
    icon: Siren,
    bn: "জরুরি সাহায্য",
    en: "Emergency",
    appBn: "জরুরি",
    appEn: "Emergency",
    ms: 5600,
    chips: [
      ["এক চাপে কল", "One-tap call"],
      ["২৪/৭", "24/7"],
    ],
    render: (c) => <EmergencyScene {...c} />,
  },
];

/* ---------------- player ---------------- */

function usePlayer(paused: boolean) {
  const [index, setIndex] = useState(0);
  const [t, setT] = useState(0);
  const [run, setRun] = useState(0);
  const state = useRef({ index: 0, t: 0 });

  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last = performance.now();
    let lastPaint = 0;
    const loop = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      const s = state.current;
      s.t += dt;
      if (s.t >= SCENES[s.index].ms) {
        s.index = (s.index + 1) % SCENES.length;
        s.t = 0;
        setIndex(s.index);
        setRun((r) => r + 1);
        lastPaint = now;
        setT(0);
      } else if (now - lastPaint > 33) {
        lastPaint = now;
        setT(s.t);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused]);

  const jump = (i: number) => {
    state.current = { index: i, t: 0 };
    setIndex(i);
    setT(0);
    setRun((r) => r + 1);
  };

  return { index, t, run, jump };
}

export function PhoneDemo({ showChapters = true, size = "md" }: { showChapters?: boolean; size?: "md" | "lg" }) {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const stage = useRef<HTMLDivElement>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const { index, t, run, jump } = usePlayer(userPaused || !visible);
  const scene = SCENES[index];
  const SceneIcon = scene.icon;

  useEffect(() => {
    const el = stage.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-26, 10]), { stiffness: 140, damping: 16 });
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [16, -8]), { stiffness: 140, damping: 16 });
  const glareX = useTransform(mx, [-0.5, 0.5], ["-40%", "60%"]);
  const chipX = useTransform(mx, [-0.5, 0.5], [-10, 10]);

  const onMove = (e: React.PointerEvent) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r) return;
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const big = size === "lg";
  const phoneW = big ? "w-[340px]" : "w-[272px] sm:w-[292px]";
  const phoneH = big ? "h-[700px]" : "h-[560px] sm:h-[600px]";

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-center">
      <div className="flex flex-col items-center">
        <div
          ref={stage}
          className="phone-stage relative px-6 py-4 sm:px-10"
          onPointerMove={onMove}
          onPointerLeave={onLeave}
        >
          <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}>
            <motion.div style={{ rotateX, rotateY, transformStyle: "preserve-3d" }} className="relative">
              {/* floating feature chips sit in front of the phone in 3D space */}
              {scene.chips.map(([bn, en], i) => (
                <motion.div
                  key={`${run}-${i}`}
                  className={`absolute z-30 flex items-center gap-1.5 whitespace-nowrap rounded-2xl bg-white/95 px-3 py-2 text-[11px] font-bold text-slate-800 shadow-xl shadow-sky-900/15 ring-1 ring-sky-100 dark:bg-slate-900/95 dark:text-white dark:ring-white/10 ${
                    i === 0 ? "-left-6 top-[92px] sm:-left-28" : "-right-6 bottom-28 sm:-right-24"
                  }`}
                  style={{ x: chipX, z: 70 }}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4 + i * 0.5, type: "spring", stiffness: 220, damping: 18 }}
                >
                  <span className={`h-2 w-2 rounded-full ${i === 0 ? "bg-orange-500" : "bg-sky-500"}`} />
                  {isBn ? bn : en}
                </motion.div>
              ))}

              <div
                className={`relative ${phoneW} ${phoneH} rounded-[54px] bg-gradient-to-b from-slate-600 via-slate-800 to-slate-900 p-[10px] shadow-[0_50px_100px_-20px_rgba(2,58,110,0.55),0_30px_60px_-30px_rgba(0,0,0,0.6),inset_0_0_0_1.5px_rgba(255,255,255,0.18)]`}
              >
                <span className="absolute -left-[3px] top-[108px] h-7 w-[3px] rounded-l bg-slate-700" />
                <span className="absolute -left-[3px] top-[150px] h-12 w-[3px] rounded-l bg-slate-700" />
                <span className="absolute -left-[3px] top-[212px] h-12 w-[3px] rounded-l bg-slate-700" />
                <span className="absolute -right-[3px] top-[170px] h-20 w-[3px] rounded-r bg-slate-700" />

                <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[44px] bg-gradient-to-b from-sky-100 via-sky-50 to-white text-slate-900">
                  <div className="absolute left-1/2 top-[10px] z-40 h-[26px] w-[90px] -translate-x-1/2 rounded-full bg-black" />
                  <div className="flex h-11 shrink-0 items-center justify-between px-7 pt-1 text-[12.5px] font-semibold">
                    <span>9:41</span>
                    <span className="flex items-center gap-1">
                      <Signal className="h-3.5 w-3.5" />
                      <Wifi className="h-3.5 w-3.5" />
                      <BatteryFull className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="flex shrink-0 gap-1 px-4 pt-1">
                    {SCENES.map((s, i) => (
                      <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-sky-900/10">
                        <span
                          className="block h-full rounded-full bg-sky-600"
                          style={{ width: i < index ? "100%" : i === index ? `${(100 * t) / s.ms}%` : "0%" }}
                        />
                      </span>
                    ))}
                  </div>

                  <div className="flex shrink-0 items-center gap-2 px-4 pb-1.5 pt-2.5">
                    <BrandLogo size={26} />
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="text-[12.5px] font-extrabold">{isBn ? scene.appBn : scene.appEn}</p>
                      <p className="text-[9.5px] font-semibold text-sky-600">{isBn ? "প্রবাসী সাথী" : "ProbashiSathi"}</p>
                    </div>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-sky-600 shadow-sm">
                      <SceneIcon className="h-3.5 w-3.5" />
                    </span>
                  </div>

                  <div className="relative min-h-0 flex-1 overflow-visible px-3">
                    <motion.div
                      key={run}
                      className="h-full"
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35 }}
                    >
                      {scene.render({ t, isBn })}
                    </motion.div>
                  </div>

                  <div className="flex h-7 shrink-0 items-center justify-center">
                    <span className="h-[5px] w-28 rounded-full bg-slate-900/80" />
                  </div>

                  <motion.div
                    className="pointer-events-none absolute inset-0 z-30"
                    style={{
                      x: glareX,
                      background: "linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.28) 48%, transparent 60%)",
                    }}
                  />
                </div>
              </div>
            </motion.div>
          </motion.div>
          <div className="mx-auto -mt-2 h-6 w-2/3 rounded-[50%] bg-sky-900/25 blur-xl dark:bg-black/50" />
        </div>

        <div className="mt-2 flex items-center gap-3 rounded-full bg-white/80 px-2 py-1.5 shadow-md ring-1 ring-sky-100 backdrop-blur dark:bg-slate-900/80 dark:ring-white/10">
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-600 text-white transition hover:bg-sky-700"
            aria-label={userPaused ? (isBn ? "চালান" : "Play") : isBn ? "থামান" : "Pause"}
          >
            {userPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          <span className="pr-3 text-xs font-bold text-slate-700 dark:text-slate-200">
            {index + 1}/{SCENES.length} · {isBn ? scene.bn : scene.en}
          </span>
        </div>
      </div>

      {showChapters && (
        <ol className="hidden w-48 shrink-0 space-y-1.5 sm:block">
          {SCENES.map((s, i) => {
            const Icon = s.icon;
            const active = i === index;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => jump(i)}
                  className={`relative flex w-full items-center gap-2.5 overflow-hidden rounded-xl px-2.5 py-2 text-left text-xs font-bold transition ${
                    active
                      ? "bg-white text-sky-800 shadow-md ring-1 ring-sky-200 dark:bg-slate-900 dark:text-sky-300 dark:ring-sky-800"
                      : "text-slate-600 hover:bg-white/60 dark:text-slate-400 dark:hover:bg-white/5"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                      active ? "bg-gradient-to-br from-sky-500 to-blue-600 text-white" : "bg-sky-100 text-sky-600 dark:bg-white/5"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="flex-1">{isBn ? s.bn : s.en}</span>
                  {s.isNew && (
                    <span className="rounded-full bg-orange-500 px-1.5 py-0.5 text-[9px] font-extrabold text-white">{isBn ? "নতুন" : "NEW"}</span>
                  )}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-sky-500" style={{ width: `${(100 * t) / s.ms}%` }} />
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
