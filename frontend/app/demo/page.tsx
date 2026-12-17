"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PhoneDemo } from "@/components/landing/PhoneDemo";
import { SkyBackdrop } from "@/components/SkyBackdrop";
import { BrandMark } from "@/components/BrandLogo";
import { useLocale } from "@/components/LocaleProvider";

export default function DemoPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  return (
    <main className="hero-glow relative isolate flex min-h-screen flex-col items-center justify-center gap-4 overflow-hidden px-4 py-8">
      <SkyBackdrop plane />
      <BrandMark />
      <p className="max-w-md text-center text-sm font-semibold text-slate-600 dark:text-slate-300">
        {isBn ? "খরচ যাচাই থেকে অভিযোগের ফলো-আপ — ১ মিনিটে পুরো অ্যাপ" : "From cost check to complaint follow-up — the whole app in a minute"}
      </p>
      <PhoneDemo showChapters={false} />
      <div className="demo-links flex flex-wrap justify-center gap-2">
        <Link href="/hub" className="btn-primary">
          {isBn ? "অ্যাপ খুলুন" : "Open the app"} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </main>
  );
}
