"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useLocale } from "@/components/LocaleProvider";
import { IconAlert, IconChat, IconFile, IconLaw, IconShield } from "@/components/icons/AppIcons";

const ITEMS = [
  { href: "/chat", Icon: IconChat, grad: "from-emerald-500 to-teal-600" },
  { href: "/laws", Icon: IconLaw, grad: "from-teal-600 to-cyan-600" },
  { href: "/emergency", Icon: IconAlert, grad: "from-red-500 to-rose-600" },
  { href: "/contract", Icon: IconFile, grad: "from-slate-600 to-slate-800" },
  { href: "/wage", Icon: IconShield, grad: "from-amber-500 to-orange-600" },
  { href: "/evidence", Icon: IconFile, grad: "from-violet-500 to-purple-600" },
  { href: "/complaint", Icon: IconShield, grad: "from-sky-500 to-blue-600" },
  { href: "/account", Icon: IconShield, grad: "from-emerald-700 to-emerald-900" },
  { href: "/ngo", Icon: IconShield, grad: "from-slate-700 to-slate-900" },
] as const;

const LABELS_BN = ["চ্যাট", "আইন", "জরুরি", "চুক্তি", "মজুরি", "প্রমাণ", "অভিযোগ", "অ্যাকাউন্ট", "এনজিও"];
const LABELS_EN = ["Chat", "Laws", "Emergency", "Contract", "Wage", "Evidence", "Complaint", "Account", "NGO"];

export function LandingFeatureGrid() {
  const { locale, t } = useLocale();
  const isBn = locale === "bn";
  const labels = isBn ? LABELS_BN : LABELS_EN;

  return (
    <section className="py-14">
      <div className="mx-auto max-w-5xl px-4">
        <h2 className="text-center text-2xl font-bold text-slate-900 dark:text-white">{t.featureTitle}</h2>
        <p className="mt-1 text-center text-xs text-slate-500">
          {isBn ? "এক স্ক্রিনে সব সেবা — কার্ডে ক্লিক করুন" : "All services on one screen — tap a card"}
        </p>
        <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-3 md:gap-3">
          {ITEMS.map((item, i) => {
            const Icon = item.Icon;
            const label =
              i === 0
                ? t.chat
                : i === 4
                  ? t.wage
                  : i === 5
                    ? t.evidence
                    : i === 6
                      ? t.complaint
                      : labels[i];
            return (
              <motion.div key={item.href} initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.03 }}>
                <Link
                  href={item.href}
                  className="flex h-[88px] flex-col justify-between rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-slate-900"
                >
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${item.grad} text-white`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-[11px] font-bold leading-tight text-slate-800 dark:text-slate-100">{label}</span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}