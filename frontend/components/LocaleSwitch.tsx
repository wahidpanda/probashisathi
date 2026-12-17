"use client";

import { useLocale } from "@/components/LocaleProvider";

export function LocaleSwitch() {
  const { locale, setLocale } = useLocale();
  return (
    <div className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-semibold dark:border-white/10 dark:bg-white/5">
      {(["bn", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          className={`h-full rounded-[10px] px-2.5 transition ${
            locale === l ? "bg-emerald-600 text-white shadow" : "text-slate-500 hover:text-slate-800 dark:hover:text-white"
          }`}
        >
          {l === "bn" ? "বাং" : "EN"}
        </button>
      ))}
    </div>
  );
}
