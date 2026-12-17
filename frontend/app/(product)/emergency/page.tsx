"use client";

import { motion } from "framer-motion";
import { Phone, PhoneCall, ShieldAlert, Siren } from "lucide-react";
import { ChatPanel } from "@/components/ChatPanel";
import { useLocale } from "@/components/LocaleProvider";
import { PageHeader } from "@/components/ui";

const LINES = [
  { num: "999", bn: "জাতীয় জরুরি সেবা", en: "National emergency", icon: Siren, cls: "from-red-500 to-rose-600" },
  { num: "16135", bn: "প্রবাসী বন্ধু কল সেন্টার", en: "Probashi Bandhu call centre", icon: PhoneCall, cls: "from-orange-500 to-red-500" },
  { num: "333", bn: "জাতীয় তথ্য ও সেবা কল সেন্টার", en: "National info & services line", icon: Phone, cls: "from-slate-600 to-slate-800" },
];

export default function EmergencyPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  return (
    <div className="space-y-5">
      <PageHeader
        icon={ShieldAlert}
        tone="red"
        title={isBn ? "জরুরি সহায়তা" : "Emergency help"}
        subtitle={isBn ? "এক ট্যাপে কল করুন অথবা নিচে লিখুন" : "Tap to call, or describe your situation below"}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        {LINES.map((l, i) => {
          const Icon = l.icon;
          return (
            <motion.a
              key={l.num}
              href={`tel:${l.num}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className={`relative flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-br p-4 text-white shadow-lg transition hover:-translate-y-0.5 ${l.cls}`}
            >
              <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-white/20">
                {i === 0 && (
                  <motion.span
                    className="absolute inset-0 rounded-xl bg-white/40"
                    animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                  />
                )}
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-xl font-extrabold tracking-wide">{l.num}</span>
                <span className="block text-xs text-white/85">{isBn ? l.bn : l.en}</span>
              </span>
            </motion.a>
          );
        })}
      </div>
      <ChatPanel intent="emergency" />
    </div>
  );
}
