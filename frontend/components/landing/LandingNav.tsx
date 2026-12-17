"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useLocale } from "@/components/LocaleProvider";
import { BrandLogo } from "@/components/BrandLogo";

export function LandingNav() {
  const { locale, setLocale, t } = useLocale();

  return (
    <motion.header
      className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/70"
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <BrandLogo size={36} />
          <span className="flex flex-col leading-tight">
            <span className="text-lg font-bold text-slate-900 dark:text-white">{t.appNameBn}</span>
            <span className="text-[10px] font-medium uppercase tracking-widest text-emerald-500">{t.appName}</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-slate-600 dark:text-slate-300 md:flex">
          <a href="#flow" className="hover:text-emerald-700 dark:hover:text-white">
            {t.watchFlow}
          </a>
          <a href="#compare" className="hover:text-emerald-700 dark:hover:text-white">
            {locale === "bn" ? "তুলনা" : "Compare"}
          </a>
          <Link href="/laws" className="hover:text-emerald-700 dark:hover:text-white">
            {locale === "bn" ? "আইন" : "Laws"}
          </Link>
          <Link href="/hub" className="hover:text-emerald-700 dark:hover:text-white">
            {t.openApp}
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setLocale("bn")}
            className={`rounded-full px-3 py-1 text-xs font-medium ${locale === "bn" ? "bg-emerald-500 text-white" : "text-slate-400"}`}
          >
            {t.langBn}
          </button>
          <button
            type="button"
            onClick={() => setLocale("en")}
            className={`rounded-full px-3 py-1 text-xs font-medium ${locale === "en" ? "bg-emerald-500 text-white" : "text-slate-400"}`}
          >
            {t.langEn}
          </button>
          <Link
            href="/hub"
            className="ml-1 hidden rounded-full bg-emerald-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-emerald-500/30 sm:inline-block"
          >
            {t.ctaPrimary}
          </Link>
        </div>
      </div>
    </motion.header>
  );
}