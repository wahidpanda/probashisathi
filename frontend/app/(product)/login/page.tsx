"use client";

import { api, getToken } from "@/lib/api";
import { clearMeCache } from "@/lib/auth-session";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, KeyRound, Lock, Mail, MessageCircle, Send, ShieldCheck, Sparkles } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { BrandLogo } from "@/components/BrandLogo";
import { Spinner } from "@/components/ui";

type MagicLinkRes = {
  magic_link: string;
  login_code: string;
  expires_in_minutes: number;
};

export default function LoginPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [challenge, setChallenge] = useState<MagicLinkRes | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [tgCode, setTgCode] = useState("");
  const [publicUid, setPublicUid] = useState<string | null>(null);

  useEffect(() => {
    if (getToken()) {
      setHasSession(true);
      api<{ public_uid: string }>("/auth/me")
        .then((m) => setPublicUid(m.public_uid))
        .catch(() => undefined);
    }
  }, []);

  async function finishLogin(res: { access_token: string; public_uid?: string; needs_ngo_selection?: boolean }) {
    localStorage.setItem("access_token", res.access_token);
    clearMeCache();
    router.push(res.needs_ngo_selection ? "/onboarding/ngo" : "/hub");
  }

  async function requestLink() {
    setError("");
    const em = email.trim().toLowerCase();
    if (!em.includes("@")) {
      setError(isBn ? "সঠিক ইমেইল লিখুন" : "Enter a valid email");
      return;
    }
    setBusy(true);
    try {
      const res = await api<MagicLinkRes>("/auth/magic-link", { method: "POST", body: JSON.stringify({ email: em }) });
      setEmail(em);
      setChallenge(res);
      setCode("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function verifyWithCode() {
    setError("");
    const digits = code.replace(/\D/g, "");
    if (digits.length !== 6) {
      setError(isBn ? "৬ অঙ্কের কোড লিখুন" : "Enter the 6-digit code");
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ access_token: string; public_uid?: string; needs_ngo_selection?: boolean }>("/auth/verify", {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase(), code: digits }),
      });
      await finishLogin(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : isBn ? "কোড ভুল বা মেয়াদ শেষ" : "Invalid or expired code");
      setBusy(false);
    }
  }

  async function getTelegramCode() {
    setError("");
    try {
      const res = await api<{ code: string }>("/auth/telegram/link-code", { method: "POST", body: "{}" });
      setTgCode(res.code);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl dark:border-white/10 dark:bg-slate-900 lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-900 p-10 text-white lg:flex">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-25" />
        <motion.div
          className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-white/10 blur-3xl"
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 7, repeat: Infinity }}
        />
        <div className="relative">
          <BrandLogo size={52} />
          <h2 className="mt-6 text-3xl font-extrabold leading-tight">
            {isBn ? "আপনার নিরাপদ প্রবাস জীবনের সাথী" : "Your companion for a safe life abroad"}
          </h2>
        </div>
        <ul className="relative space-y-4 text-sm">
          {[
            [Sparkles, isBn ? "বাংলায় AI আইনি সহায়তা" : "AI legal help in Bangla"],
            [Lock, isBn ? "এনক্রিপ্টেড প্রমাণ ভল্ট" : "Encrypted evidence vault"],
            [ShieldCheck, isBn ? "এনজিওর মাধ্যমে অভিযোগ" : "Complaints through your NGO"],
          ].map(([Icon, text], i) => {
            const I = Icon as typeof Lock;
            return (
              <li key={i} className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                  <I className="h-4 w-4" />
                </span>
                {text as string}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="space-y-6 p-6 md:p-10">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">{isBn ? "লগইন" : "Sign in"}</h1>
          <p className="mt-1 text-sm text-slate-500">{isBn ? "পাসওয়ার্ড লাগবে না — ইমেইলে কোড যাবে" : "No password — we email you a code"}</p>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</p>
        )}

        {hasSession && publicUid && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-500/10">
            <div>
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">{isBn ? "আপনি লগইন আছেন · UID" : "Signed in · UID"}</p>
              <p className="font-mono text-xl font-extrabold text-emerald-900 dark:text-emerald-200">{publicUid}</p>
            </div>
            <Link href="/hub" className="btn-primary">
              {isBn ? "হাবে যান" : "Go to hub"} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        <AnimatePresence mode="wait">
          {!challenge ? (
            <motion.div key="email" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-3">
              <label className="label">{isBn ? "ইমেইল" : "Email"}</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  className="input py-3 pl-10 text-base"
                  placeholder={isBn ? "আপনার ইমেইল" : "you@example.com"}
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && requestLink()}
                  disabled={busy}
                />
              </div>
              <button type="button" className="btn-primary w-full py-3 text-base" onClick={requestLink} disabled={busy}>
                {busy ? <Spinner /> : <Send className="h-4 w-4" />} {isBn ? "লগইন কোড পাঠান" : "Send login code"}
              </button>
            </motion.div>
          ) : (
            <motion.div key="code" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {isBn ? `${email}-এ কোড পাঠানো হয়েছে। ${challenge.expires_in_minutes} মিনিটের মধ্যে ব্যবহার করুন।` : `Code sent to ${email}. Valid for ${challenge.expires_in_minutes} minutes.`}
              </p>
              {challenge.login_code && (
                <p className="rounded-xl bg-slate-50 p-3 text-center font-mono text-2xl font-bold tracking-[0.4em] text-emerald-800 dark:bg-white/5 dark:text-emerald-300">
                  {challenge.login_code}
                </p>
              )}
              <label className="label">{isBn ? "৬ অঙ্কের কোড" : "6-digit code"}</label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  className="input py-3 pl-10 text-center font-mono text-2xl tracking-[0.5em]"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="••••••"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  onKeyDown={(e) => e.key === "Enter" && verifyWithCode()}
                  disabled={busy}
                  autoFocus
                />
              </div>
              <button type="button" className="btn-primary w-full py-3 text-base" onClick={verifyWithCode} disabled={busy}>
                {busy ? <Spinner /> : <ShieldCheck className="h-4 w-4" />} {isBn ? "লগইন করুন" : "Sign in"}
              </button>
              <div className="flex justify-between text-xs">
                <button type="button" className="font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white" onClick={() => setChallenge(null)}>
                  ← {isBn ? "ইমেইল বদলান" : "Change email"}
                </button>
                <a href={challenge.magic_link} className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400">
                  {isBn ? "এক ক্লিকে লগইন" : "One-click link"}
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {hasSession && (
          <div className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 dark:border-sky-900 dark:bg-sky-500/10">
            <p className="flex items-center gap-2 text-sm font-bold text-sky-900 dark:text-sky-200">
              <MessageCircle className="h-4 w-4" /> {isBn ? "টেলিগ্রাম লিংক" : "Link Telegram"}
            </p>
            <button type="button" className="btn w-full bg-sky-600 text-white hover:bg-sky-500" onClick={getTelegramCode}>
              {isBn ? "লিংক কোড নিন" : "Get link code"}
            </button>
            {tgCode && (
              <p className="rounded-lg bg-white p-3 text-center font-mono text-lg font-bold text-sky-800 dark:bg-slate-900 dark:text-sky-300">/link {tgCode}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
