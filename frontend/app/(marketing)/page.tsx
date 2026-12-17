"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Clock, Languages, Lock, PlayCircle, Scale, ShieldCheck, Siren } from "lucide-react";
import { LandingNav } from "@/components/landing/LandingNav";
import { PhoneDemo } from "@/components/landing/PhoneDemo";
import { HorizontalHowItWorks } from "@/components/landing/HorizontalHowItWorks";
import { NewFeaturesFlow } from "@/components/landing/NewFeaturesFlow";
import { SkyBackdrop } from "@/components/SkyBackdrop";
import { MarketComparison } from "@/components/landing/MarketComparison";
import { LandingFeatureGrid } from "@/components/landing/LandingFeatureGrid";
import { Features } from "@/components/landing/Features";
import { useLocale } from "@/components/LocaleProvider";
import { BrandMark } from "@/components/BrandLogo";

export default function LandingPage() {
  const { t, locale } = useLocale();
  const isBn = locale === "bn";

  const stats = [
    { icon: Clock, v: "24/7", l: isBn ? "সবসময় সহায়তা" : "Always on" },
    { icon: Languages, v: isBn ? "বাংলা" : "Bangla", l: isBn ? "নিজের ভাষায়" : "Native language" },
    { icon: Lock, v: "AES", l: isBn ? "এনক্রিপ্টেড প্রমাণ" : "Encrypted proof" },
    { icon: Scale, v: "BMET", l: isBn ? "আইনের সূত্রসহ" : "Law-cited" },
  ];

  return (
    <div className="relative isolate">
      <SkyBackdrop fixed dense={false} />
      <LandingNav />

      <div className="hero-glow relative overflow-hidden">
        <SkyBackdrop plane />
        <section className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:py-20 lg:grid-cols-[0.9fr_1.1fr]">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="chip bg-white py-1 text-sky-800 shadow-sm ring-1 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              {isBn ? "প্রবাসী শ্রমিকদের জন্য AI সুরক্ষা" : "AI protection for migrant workers"}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.15] tracking-tight text-slate-900 dark:text-white md:text-5xl lg:text-[3.4rem]">
              {t.heroTitle.split(" ").slice(0, -2).join(" ")}{" "}
              <span className="bg-gradient-to-r from-sky-600 to-blue-500 bg-clip-text text-transparent">
                {t.heroTitle.split(" ").slice(-2).join(" ")}
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">{t.heroSubtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/hub" className="btn-primary px-6 py-3 text-base">
                {t.ctaPrimary} <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#flow" className="btn-outline px-6 py-3 text-base">
                <PlayCircle className="h-4 w-4" /> {t.watchFlow}
              </a>
              <Link href="/emergency" className="btn-danger px-4 py-3">
                <Siren className="h-4 w-4" /> 16135
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((s, i) => {
                const Icon = s.icon;
                return (
                  <motion.div
                    key={s.l}
                    className="card p-3"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + i * 0.08 }}
                  >
                    <Icon className="h-4 w-4 text-sky-600" />
                    <p className="mt-1.5 text-lg font-extrabold text-slate-900 dark:text-white">{s.v}</p>
                    <p className="text-[11px] text-slate-500">{s.l}</p>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
          <motion.div id="demo" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15 }}>
            <PhoneDemo />
          </motion.div>
        </section>
      </div>

      <HorizontalHowItWorks />
      <NewFeaturesFlow />
      <MarketComparison />
      <LandingFeatureGrid />
      <Features />

      <section className="px-4 py-16">
        <motion.div
          className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-b from-sky-400 via-sky-600 to-blue-800 p-8 text-center text-white shadow-2xl shadow-sky-700/30 md:p-12"
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
        >
          <SkyBackdrop dense={false} />
          <h2 className="relative text-2xl font-extrabold md:text-4xl">
            {isBn ? "বিদেশ যাওয়ার আগে, আর বিদেশে থাকাকালীন — সাথে আছি" : "Before you go, and while you're there — we're with you"}
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sky-50/90">{isBn ? t.taglineBn : t.tagline}</p>
          <Link href="/hub" className="relative mt-7 inline-flex items-center gap-2 rounded-2xl bg-white px-7 py-3.5 font-bold text-sky-800 shadow-lg transition hover:-translate-y-0.5">
            {t.ctaPrimary} <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-10 dark:border-white/10 dark:bg-slate-950">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 md:flex-row">
          <BrandMark compact />
          <p className="max-w-md text-center md:text-right">{isBn ? t.disclaimerBn : t.disclaimer}</p>
        </div>
      </footer>
    </div>
  );
}
