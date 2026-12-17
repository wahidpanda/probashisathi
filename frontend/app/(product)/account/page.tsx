"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { fetchMe, logout, useClientSession, type UserMe } from "@/lib/auth-session";
import Link from "next/link";

export default function AccountPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const [me, setMe] = useState<UserMe | null>(null);
  const [loading, setLoading] = useState(true);
  const hasSession = useClientSession();

  useEffect(() => {
    if (!hasSession) {
      setMe(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchMe().then((user) => {
      setMe(user);
      setLoading(false);
    });
  }, [hasSession]);

  if (loading) {
    return (
      <p className="text-slate-600">{isBn ? "লোড হচ্ছে…" : "Loading…"}</p>
    );
  }

  if (!me) {
    return (
      <div className="space-y-4">
        <p className="text-slate-600">{isBn ? "লগইন নেই।" : "Not logged in."}</p>
        <Link href="/login" className="inline-block rounded-xl bg-emerald-700 px-4 py-2 text-white">
          {isBn ? "লগইন" : "Login"}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">{isBn ? "অ্যাকাউন্ট" : "Account"}</h1>
      <section className="rounded-2xl border bg-white p-4 dark:border-white/10 dark:bg-slate-900/80">
        <p className="text-xs text-slate-500">{isBn ? "আপনার UID (টেলিগ্রামে লাগবে)" : "Your UID (for Telegram)"}</p>
        <p className="mt-1 font-mono text-2xl font-bold tracking-wide text-emerald-800 dark:text-emerald-300">
          {me.public_uid}
        </p>
        <p className="mt-3 text-sm text-slate-600">{me.email}</p>
        <p className="mt-1 text-xs text-slate-500">
          Telegram: {me.telegram_linked ? (isBn ? "লিংক" : "Linked") : isBn ? "লিংক নেই" : "Not linked"}
        </p>
      </section>
      <p className="text-sm text-slate-600">
        {isBn
          ? "টেলিগ্রাম: /login ইমেইল → উপরের UID পাঠান।"
          : "Telegram: /login email → send the UID above."}
      </p>
      <button type="button" onClick={logout} className="w-full rounded-xl bg-red-600 py-3 text-white">
        {isBn ? "লগআউট" : "Log out"}
      </button>
    </div>
  );
}