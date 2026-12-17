"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowUpRight, BadgeCheck, Building2, MessageCircle, ShieldCheck } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { useMe } from "@/lib/auth-session";
import { NAV_ITEMS } from "@/lib/nav";

export default function HubPage() {
  const { t, locale } = useLocale();
  const isBn = locale === "bn";
  const router = useRouter();
  const { me, loading } = useMe();

  useEffect(() => {
    if (me?.needs_ngo_selection) router.replace("/onboarding/ngo");
  }, [me, router]);

  const services = NAV_ITEMS.filter((n) => n.href !== "/hub" && n.href !== "/account");

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 p-6 text-white shadow-xl shadow-emerald-700/20 md:p-8"
      >
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-30" />
        <motion.div
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl"
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 6, repeat: Infinity }}
        />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-sm font-medium text-emerald-100">{isBn ? "স্বাগতম" : "Welcome"}</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight md:text-3xl">{t.hubWelcome}</h1>
            <p className="mt-2 max-w-md text-sm text-emerald-50/90">{isBn ? t.taglineBn : t.tagline}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {loading ? (
                <span className="h-7 w-40 animate-pulse rounded-full bg-white/20" />
              ) : me ? (
                <>
                  <span className="chip bg-white/15 py-1 text-white ring-1 ring-white/20">
                    <BadgeCheck className="h-3.5 w-3.5" /> UID {me.public_uid}
                  </span>
                  {me.ngo_name && (
                    <span className="chip bg-white/15 py-1 text-white ring-1 ring-white/20">
                      <Building2 className="h-3.5 w-3.5" /> {me.ngo_name}
                    </span>
                  )}
                </>
              ) : (
                <Link href="/login" className="chip bg-white py-1 text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5" /> {isBn ? "লগইন করে সুরক্ষিত থাকুন" : "Log in to stay protected"}
                </Link>
              )}
            </div>
          </div>
          <Link
            href="/chat"
            className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-emerald-800 shadow-lg transition hover:-translate-y-0.5"
          >
            <MessageCircle className="h-4 w-4" />
            {isBn ? "AI-কে জিজ্ঞাসা করুন" : "Ask the AI"}
          </Link>
        </div>
      </motion.section>

      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
          {isBn ? "সেবাসমূহ" : "Services"}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {services.map((s, i) => {
            const Icon = s.icon;
            const href = s.href === "/account" && !me && !loading ? "/login" : s.href;
            const danger = s.href === "/emergency";
            return (
              <motion.div
                key={s.href}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.04 * i, duration: 0.3 }}
              >
                <Link
                  href={href}
                  className={`card card-hover group relative flex h-full flex-col items-start gap-2.5 p-3.5 sm:flex-row sm:items-center sm:gap-3 md:p-4 ${
                    danger ? "border-red-200 dark:border-red-900/60" : ""
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md sm:h-11 sm:w-11 ${s.grad}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold leading-tight text-slate-900 dark:text-white sm:truncate">
                      {isBn ? s.bn : s.en}
                    </span>
                    <span className="mt-0.5 line-clamp-1 block text-xs text-slate-500">{isBn ? s.descBn : s.descEn}</span>
                  </span>
                  <ArrowUpRight className="absolute right-3 top-3 h-4 w-4 text-slate-300 transition group-hover:text-emerald-500" />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
