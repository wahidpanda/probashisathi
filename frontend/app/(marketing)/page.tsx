"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { LandingNav } from "@/components/landing/LandingNav";
import { BrowserDemo } from "@/components/landing/BrowserDemo";
import { HorizontalHowItWorks } from "@/components/landing/HorizontalHowItWorks";
import { MarketComparison } from "@/components/landing/MarketComparison";
import { LandingFeatureGrid } from "@/components/landing/LandingFeatureGrid";
import { Features } from "@/components/landing/Features";
import { useLocale } from "@/components/LocaleProvider";
import { BrandLogo } from "@/components/BrandLogo";

export default function LandingPage() {
  const { t, locale } = useLocale();

  return (
    <>
      <LandingNav />
      <div className="hero-glow relative overflow-hidden">
        <motion.div
          className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-emerald-400/25 blur-3xl dark:bg-emerald-500/30"
          animate={{ x: [0, 40, 0], y: [0, 20, 0] }}
          transition={{ duration: 10, repeat: Infinity }}
        />
        <motion.div
          className="pointer-events-none absolute -right-20 top-40 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl"
          animate={{ x: [0, -30, 0] }}
          transition={{ duration: 12, repeat: Infinity }}
        />

        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-2 md:py-24">
          <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }}>
            <div className="mb-4 flex items-center gap-3">
              <BrandLogo size={48} />
              <div>
                <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">{t.appNameBn}</p>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-emerald-600">{t.appName}</p>
              </div>
            </div>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white md:text-5xl lg:text-6xl">
              {t.heroTitle}
            </h1>
            <p className="mt-5 max-w-lg text-lg text-slate-600 dark:text-slate-300">{t.heroSubtitle}</p>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{locale === "bn" ? t.taglineBn : t.tagline}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/hub"
                className="rounded-full bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-emerald-500/30 transition hover:bg-emerald-500"
              >
                {t.ctaPrimary}
              </Link>
              <a
                href="#flow"
                className="rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 dark:border-white/20 dark:bg-white/5 dark:text-white"
              >
                {t.ctaSecondary}
              </a>
              <a
                href="#compare"
                className="rounded-full border border-emerald-300 px-6 py-3 text-sm font-semibold text-emerald-800 dark:text-emerald-300"
              >
                {locale === "bn" ? "তুলনা দেখুন" : "Compare"}
              </a>
            </div>
          </motion.div>
          <BrowserDemo />
        </section>
      </div>

      <HorizontalHowItWorks />

      <div id="compare">
        <MarketComparison />
      </div>

      <LandingFeatureGrid />

      <div className="bg-white dark:bg-slate-900">
        <Features />
      </div>

      <footer className="border-t border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500 dark:border-white/10 dark:bg-slate-950">
        <BrandLogo size={32} className="mx-auto mb-2" />
        <p>{locale === "bn" ? t.disclaimerBn : t.disclaimer}</p>
        <Link href="/hub" className="mt-3 inline-block font-medium text-emerald-700 dark:text-emerald-400">
          {t.openApp} →
        </Link>
      </footer>
    </>
  );
}