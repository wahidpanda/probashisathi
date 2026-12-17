"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { NAV_ITEMS } from "@/lib/nav";

const LONG: Record<string, { bn: string; en: string }> = {
  "/chat": { bn: "বাংলায় প্রশ্ন করুন, আইনের সূত্রসহ উত্তর পান", en: "Ask in Bangla, get law-cited answers" },
  "/laws": { bn: "BMET, OEP ও বৈদেশিক কর্মসংস্থান আইন খুঁজুন", en: "Search BMET, OEP and overseas employment law" },
  "/complaint": { bn: "রেডি টেমপ্লেটে অভিযোগ, এনজিও রিভিউ", en: "Template complaints with NGO review" },
  "/check": { bn: "এজেন্সির অভিযোগ রেকর্ড ও সরকারি খরচের সাথে মিলিয়ে দেখুন", en: "Agency complaint record and the government fee cap" },
  "/evidence": { bn: "চুক্তি ও রসিদ এনক্রিপ্টেড সংরক্ষণ", en: "Contracts & receipts stored encrypted" },
  "/contract": { bn: "চুক্তির ছবি দিন, ঝুঁকি দেখুন", en: "Upload a contract, see the risks" },
  "/wage": { bn: "প্রতি মাসের মজুরি ও বকেয়া হিসাব", en: "Track monthly pay and arrears" },
  "/emergency": { bn: "এক ট্যাপে ৯৯৯ ও প্রবাসী বন্ধু ১৬১৩৫", en: "One tap to 999 and Probashi Bandhu 16135" },
  "/account": { bn: "UID দিয়ে টেলিগ্রাম বট লিংক", en: "Link the Telegram bot with your UID" },
  "/ngo": { bn: "এনজিওর জন্য কেস ও অ্যানালিটিক্স", en: "Cases and analytics for NGOs" },
};

export function LandingFeatureGrid() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const items = NAV_ITEMS.filter((n) => n.href !== "/hub" && n.href !== "/account");

  return (
    <section id="features" className="scroll-mt-20 py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip bg-violet-100 text-violet-800 dark:bg-violet-500/10 dark:text-violet-300">
            {isBn ? "সব ফিচার" : "All features"}
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white md:text-4xl">
            {isBn ? "এক অ্যাপে সব সুরক্ষা" : "Every safeguard in one app"}
          </h2>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          {items.map((item, i) => {
            const Icon = item.icon;
            const long = LONG[item.href];
            return (
              <motion.div
                key={item.href}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.04 }}
              >
                <Link href={item.href} className="card card-hover group flex h-full items-start gap-3 p-3.5 md:gap-4 md:p-5">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md md:h-12 md:w-12 ${item.grad}`}
                  >
                    <Icon className="h-5 w-5 md:h-6 md:w-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1 text-sm font-bold text-slate-900 dark:text-white md:text-base">
                      {isBn ? item.bn : item.en}
                      <ArrowRight className="hidden h-4 w-4 -translate-x-1 text-emerald-500 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100 md:block" />
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-slate-500 md:text-sm">
                      {long ? (isBn ? long.bn : long.en) : isBn ? item.descBn : item.descEn}
                    </span>
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
