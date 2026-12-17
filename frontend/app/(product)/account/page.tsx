"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { fetchMe, logout, useClientSession, type UserMe } from "@/lib/auth-session";
import { api } from "@/lib/api";
import Link from "next/link";

export default function AccountPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const [me, setMe] = useState<UserMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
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

  async function deleteAccount() {
    const ok = window.confirm(
      isBn
        ? "অ্যাকাউন্ট ও চ্যাট ইতিহাস স্থায়ীভাবে মুছে যাবে। নিশ্চিত?"
        : "Permanently delete your account and chat history?"
    );
    if (!ok) return;
    setDeleting(true);
    try {
      await api("/auth/me", { method: "DELETE" });
      logout();
    } catch {
      alert(isBn ? "মুছতে পারিনি। আবার চেষ্টা করুন।" : "Delete failed. Try again.");
      setDeleting(false);
    }
  }

  if (loading) {
    return <p className="text-slate-600">{isBn ? "লোড হচ্ছে…" : "Loading…"}</p>;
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

  const tgBot = me.telegram_bot_username?.replace("@", "");
  const tgLink = tgBot ? `https://t.me/${tgBot}` : null;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">{isBn ? "আমার প্রোফাইল" : "My profile"}</h1>
      <section className="rounded-2xl border bg-white p-4 dark:border-white/10 dark:bg-slate-900/80">
        <p className="text-xs text-slate-500">{isBn ? "UID" : "UID"}</p>
        <p className="mt-1 font-mono text-2xl font-bold tracking-wide text-emerald-800 dark:text-emerald-300">
          {me.public_uid}
        </p>
        <p className="mt-3 text-sm text-slate-600">{me.email}</p>
        {me.ngo_name && (
          <p className="mt-2 text-sm text-emerald-800 dark:text-emerald-300">
            {isBn ? "এনজিও" : "NGO"}: <span className="font-medium">{me.ngo_name}</span>
          </p>
        )}
        {me.display_name && <p className="text-sm text-slate-600">{me.display_name}</p>}
        <p className="mt-2 text-xs text-slate-500">
          Telegram:{" "}
          {me.telegram_linked
            ? isBn
              ? "লিংক করা"
              : "Linked"
            : isBn
              ? "এখনও লিংক নেই"
              : "Not linked yet"}
        </p>
      </section>

      <section className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
        <h2 className="font-semibold text-emerald-900 dark:text-emerald-200">
          {isBn ? "টেলিগ্রাম বট" : "Telegram bot"}
        </h2>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
          {isBn
            ? "ওয়েব ও বটে একই চ্যাট ইতিহাস। বটে ইমেইল → ইমেইলের কোড দিয়ে লগইন করুন, তারপর স্বাভাবিক কথা বলুন।"
            : "Same chat history on web and bot. On Telegram: send email → 6-digit code from email → chat freely."}
        </p>
        {tgLink && (
          <a
            href={tgLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block rounded-xl bg-[#229ED9] px-4 py-2 text-sm font-medium text-white"
          >
            {isBn ? "টেলিগ্রামে খুলুন" : "Open in Telegram"} (@{tgBot})
          </a>
        )}
      </section>

      <Link
        href="/chat"
        className="block rounded-xl border border-slate-200 py-3 text-center text-sm font-medium dark:border-white/10"
      >
        {isBn ? "ওয়েব চ্যাট ইতিহাস" : "Web chat history"}
      </Link>

      <button type="button" onClick={logout} className="w-full rounded-xl bg-slate-700 py-3 text-white">
        {isBn ? "লগআউট" : "Log out"}
      </button>
      <button
        type="button"
        onClick={deleteAccount}
        disabled={deleting}
        className="w-full rounded-xl border border-red-300 py-3 text-red-700 disabled:opacity-50 dark:border-red-800 dark:text-red-400"
      >
        {deleting ? "…" : isBn ? "অ্যাকাউন্ট মুছুন" : "Delete account"}
      </button>
    </div>
  );
}