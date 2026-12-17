"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useLocale } from "@/components/LocaleProvider";
import { getToken } from "@/lib/api";
import { useEffect, useState } from "react";
import { fetchMe, useClientSession, type UserMe } from "@/lib/auth-session";

export default function HubPage() {
  const { t, locale } = useLocale();
  const [me, setMe] = useState<UserMe | null>(null);
  const hasSession = useClientSession();

  useEffect(() => {
    if (!getToken()) return;
    fetchMe().then((user) => {
      setMe(user);
      if (user?.needs_ngo_selection) {
        window.location.href = "/onboarding/ngo";
      }
    });
  }, [hasSession]);

  const links = [
    { href: "/chat", label: t.chat, desc: locale === "bn" ? "AI সহকারী + সূত্র" : "AI + citations", grad: "from-emerald-500 to-teal-600" },
    { href: "/laws", label: locale === "bn" ? "আইন ও নিয়ম" : "Laws & rules", desc: locale === "bn" ? "BMET · OEP · ধারা" : "BMET · OEP · sections", grad: "from-teal-600 to-cyan-700" },
    { href: "/emergency", label: t.emergency, desc: "999 · 16135", grad: "from-red-500 to-rose-600", danger: true },
    { href: "/contract", label: t.contract, desc: locale === "bn" ? "আপলোড ও স্ক্রিন" : "Upload & screen", grad: "from-slate-600 to-slate-800" },
    { href: "/wage", label: t.wage, desc: locale === "bn" ? "হিসাব রাখুন" : "Track pay", grad: "from-amber-500 to-orange-600" },
    { href: "/evidence", label: t.evidence, desc: locale === "bn" ? "নিরাপদ ভল্ট" : "Secure vault", grad: "from-violet-500 to-purple-600" },
    { href: "/complaint", label: t.complaint, desc: locale === "bn" ? "খসড়া অভিযোগ" : "Draft complaint", grad: "from-sky-500 to-blue-600" },
    {
      href: hasSession ? "/account" : "/login",
      label: hasSession ? (locale === "bn" ? "অ্যাকাউন্ট" : "Account") : t.login,
      desc: me?.public_uid ? me.public_uid : locale === "bn" ? "ম্যাজিক লিংক" : "Magic link",
      grad: "from-emerald-700 to-emerald-900",
    },
    {
      href: "/ngo",
      label: locale === "bn" ? "এনজিও পোর্টাল" : "NGO portal",
      desc: locale === "bn" ? "কেস ও অভিযোগ" : "Cases & complaints",
      grad: "from-slate-700 to-slate-900",
    },
  ];

  return (
    <div className="space-y-6">
      <motion.h1
        className="text-2xl font-bold text-emerald-950 dark:text-emerald-100"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {t.hubWelcome}
      </motion.h1>
      <p className="text-sm text-slate-600">{locale === "bn" ? t.taglineBn : t.tagline}</p>
      <ul className="grid gap-4">
        {links.map((l, i) => (
          <motion.li
            key={l.href}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Link
              href={l.href}
              className={`group flex items-center gap-4 overflow-hidden rounded-2xl border bg-white p-4 shadow-md transition hover:shadow-xl ${
                l.danger ? "border-red-200" : "border-slate-100"
              }`}
            >
              <div className={`h-12 w-12 shrink-0 rounded-xl bg-gradient-to-br ${l.grad} opacity-90 shadow-lg`} />
              <div>
                <span className="block font-semibold text-slate-900 group-hover:text-emerald-800">{l.label}</span>
                <span className="text-xs text-slate-500">{l.desc}</span>
              </div>
            </Link>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}