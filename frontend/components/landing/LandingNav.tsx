"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LocaleSwitch } from "@/components/LocaleSwitch";
import { useLocale } from "@/components/LocaleProvider";
import { BrandMark } from "@/components/BrandLogo";
import { InstallAppButton } from "@/components/InstallApp";

export function LandingNav() {
  const { locale, t } = useLocale();
  const isBn = locale === "bn";
  const links = [
    { href: "#flow", label: t.watchFlow },
    { href: "#new", label: isBn ? "নতুন" : "New" },
    { href: "#compare", label: isBn ? "তুলনা" : "Compare" },
    { href: "#features", label: isBn ? "ফিচার" : "Features" },
    { href: "/ngo", label: isBn ? "এনজিও" : "For NGOs" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/70 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/">
          <BrandMark />
        </Link>
        <nav className="hidden items-center gap-1 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-lg px-3 py-2 transition hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/5 dark:hover:text-white"
            >
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <InstallAppButton compact />
          <LocaleSwitch />
          <ThemeToggle />
          <Link href="/hub" className="btn-primary hidden h-9 py-0 sm:inline-flex">
            {t.openApp} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
