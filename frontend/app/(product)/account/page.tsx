"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Building2, Copy, LogIn, LogOut, Mail, MessageCircle, Send, Trash2, UserRound } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { logout, useMe } from "@/lib/auth-session";
import { api } from "@/lib/api";
import { EmptyState, PageHeader, Spinner } from "@/components/ui";

export default function AccountPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const { me, loading } = useMe();
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

  async function deleteAccount() {
    const ok = window.confirm(
      isBn ? "অ্যাকাউন্ট ও চ্যাট ইতিহাস স্থায়ীভাবে মুছে যাবে। নিশ্চিত?" : "Permanently delete your account and chat history?"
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
    return (
      <div className="space-y-4">
        <div className="skeleton h-12 w-64" />
        <div className="skeleton h-44" />
        <div className="skeleton h-32" />
      </div>
    );
  }

  if (!me) {
    return (
      <div className="mx-auto max-w-md pt-10">
        <EmptyState icon={UserRound} title={isBn ? "আপনি লগইন করেননি" : "You're not logged in"} />
        <Link href="/login" className="btn-primary mt-4 w-full">
          <LogIn className="h-4 w-4" /> {isBn ? "লগইন" : "Log in"}
        </Link>
      </div>
    );
  }

  const tgBot = me.telegram_bot_username?.replace("@", "");
  const tgLink = tgBot ? `https://t.me/${tgBot}` : null;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader icon={UserRound} title={isBn ? "আমার প্রোফাইল" : "My profile"} subtitle={me.email ?? undefined} />

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-800 p-6 text-white shadow-xl">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-25" />
        <p className="relative text-xs font-semibold uppercase tracking-widest text-emerald-100">{isBn ? "আপনার UID" : "Your UID"}</p>
        <div className="relative mt-1 flex items-center gap-3">
          <p className="font-mono text-3xl font-extrabold tracking-wider">{me.public_uid}</p>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(me.public_uid ?? "");
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold hover:bg-white/25"
          >
            <Copy className="h-3.5 w-3.5" /> {copied ? (isBn ? "কপি হয়েছে" : "Copied") : isBn ? "কপি" : "Copy"}
          </button>
        </div>
        <div className="relative mt-4 flex flex-wrap gap-2 text-xs">
          {me.email && <span className="chip bg-white/15 py-1 text-white"><Mail className="h-3.5 w-3.5" />{me.email}</span>}
          {me.ngo_name && <span className="chip bg-white/15 py-1 text-white"><Building2 className="h-3.5 w-3.5" />{me.ngo_name}</span>}
          <span className="chip bg-white/15 py-1 text-white">
            <BadgeCheck className="h-3.5 w-3.5" />
            Telegram: {me.telegram_linked ? (isBn ? "লিংক করা" : "Linked") : isBn ? "লিংক নেই" : "Not linked"}
          </span>
        </div>
      </section>

      <section className="card flex flex-wrap items-center gap-4 p-5">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#229ED9] text-white shadow-lg">
          <Send className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-slate-900 dark:text-white">{isBn ? "টেলিগ্রাম বট" : "Telegram bot"}</p>
          <p className="text-sm text-slate-500">
            {isBn ? "বটে ইমেইল → ইমেইলের কোড দিন, তারপর স্বাভাবিক কথা বলুন। ওয়েবের সাথে ইতিহাস একই।" : "Send your email → the 6-digit code, then chat. History syncs with web."}
          </p>
        </div>
        {tgLink && (
          <a href={tgLink} target="_blank" rel="noopener noreferrer" className="btn bg-[#229ED9] text-white hover:opacity-90">
            @{tgBot}
          </a>
        )}
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/chat" className="btn-outline py-3">
          <MessageCircle className="h-4 w-4" /> {isBn ? "চ্যাট ইতিহাস" : "Chat history"}
        </Link>
        <button type="button" onClick={logout} className="btn-dark py-3">
          <LogOut className="h-4 w-4" /> {isBn ? "লগআউট" : "Log out"}
        </button>
        <button type="button" onClick={deleteAccount} disabled={deleting} className="btn-danger py-3">
          {deleting ? <Spinner /> : <Trash2 className="h-4 w-4" />} {isBn ? "অ্যাকাউন্ট মুছুন" : "Delete account"}
        </button>
      </div>
    </div>
  );
}
