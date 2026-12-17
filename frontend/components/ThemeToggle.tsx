"use client";

import { useLocale } from "@/components/LocaleProvider";
import { useTheme } from "@/components/ThemeProvider";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const { locale } = useLocale();
  const label = theme === "day" ? (locale === "bn" ? "রাত" : "Night") : locale === "bn" ? "দিন" : "Day";

  return (
    <button
      type="button"
      onClick={toggle}
      className={`rounded-full border border-slate-300/50 bg-white/80 px-3 py-1 text-xs font-medium text-slate-700 shadow-sm backdrop-blur transition hover:bg-emerald-50 dark:border-white/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 ${className}`}
      aria-label="Toggle day/night mode"
    >
      {theme === "day" ? "🌙" : "☀️"} {label}
    </button>
  );
}