"use client";

import { api, getToken } from "@/lib/api";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";

const COPY = {
  bn: {
    title: "লগইন",
    web: "ওয়েব লগইন",
    emailPh: "আপনার ইমেইল",
    send: "লগইন লিংক পাঠান",
    afterSend:
      "ইমেইলে লিংক যাবে। এখনই লগইন করতে নিচের বাটন চাপুন, অথবা ৬ অঙ্কের কোড লিখুন। (ডেভ মোডে কোড এখানেই দেখায় — প্রডাকশনে শুধু ইমেইলে।)",
    oneClick: "এক ক্লিকে লগইন",
    codeLabel: "৬ অঙ্কের কোড",
    codeBtn: "কোড দিয়ে লগইন",
    success: "লগইন সফল! হাবে যাচ্ছেন…",
    invalidEmail: "সঠিক ইমেইল লিখুন",
    tgTitle: "টেলিগ্রাম",
    uidTitle: "আপনার UID",
    uidHint: "এই কোড টেলিগ্রামে লাগবে — /login ইমেইল → UID পাঠান।",
    tgBody: "১) এখানে লগইন করুন (UID পাবেন) ২) বটে `/login ইমেইল` ৩) UID পাঠান",
    tgBtn: "টেলিগ্রাম লিংক কোড",
    tgSend: "বটে পাঠান",
    hub: "হাবে যান",
  },
  en: {
    title: "Login",
    web: "Web login",
    emailPh: "Your email",
    send: "Send login link",
    afterSend:
      "We will email the link. For now, use the button below or enter the 6-digit code. (Dev mode shows the code here; production emails it only.)",
    oneClick: "Log in with one click",
    codeLabel: "6-digit code",
    codeBtn: "Log in with code",
    success: "Logged in! Opening hub…",
    invalidEmail: "Enter a valid email",
    tgTitle: "Telegram",
    uidTitle: "Your UID",
    uidHint: "Use this in Telegram: /login email → send UID.",
    tgBody: "1) Log in here (get UID) 2) Bot: `/login email` 3) Send UID",
    tgBtn: "Get Telegram link code",
    tgSend: "Send to bot",
    hub: "Go to hub",
  },
};

type MagicLinkRes = {
  magic_link: string;
  login_code: string;
  expires_in_minutes: number;
};

export default function LoginPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const t = isBn ? COPY.bn : COPY.en;
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [challenge, setChallenge] = useState<MagicLinkRes | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [tgCode, setTgCode] = useState("");
  const [publicUid, setPublicUid] = useState<string | null>(null);

  useEffect(() => {
    setHasSession(!!getToken());
    if (getToken()) {
      api<{ public_uid: string }>("/auth/me")
        .then((m) => setPublicUid(m.public_uid))
        .catch(() => undefined);
    }
  }, [loggedIn]);

  async function finishLogin(res: {
    access_token: string;
    public_uid?: string;
    needs_ngo_selection?: boolean;
  }) {
    localStorage.setItem("access_token", res.access_token);
    if (res.public_uid) setPublicUid(res.public_uid);
    setLoggedIn(true);
    setHasSession(true);
    if (res.needs_ngo_selection) {
      router.push("/onboarding/ngo");
      return;
    }
    router.push("/hub");
  }

  async function requestLink() {
    setError("");
    const em = email.trim().toLowerCase();
    if (!em.includes("@")) {
      setError(t.invalidEmail);
      return;
    }
    setBusy(true);
    try {
      const res = await api<MagicLinkRes>("/auth/magic-link", {
        method: "POST",
        body: JSON.stringify({ email: em }),
      });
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
      const res = await api<{ access_token: string; public_uid?: string }>("/auth/verify", {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase(), code: digits }),
      });
      await finishLogin(res);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : isBn
            ? "কোড ভুল বা মেয়াদ শেষ। নতুন লিংক পাঠান।"
            : "Invalid or expired code. Request a new link.",
      );
    } finally {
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
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-xl font-bold text-emerald-950 dark:text-emerald-100">{t.title}</h1>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
          {error}
        </p>
      )}
      {(loggedIn || publicUid) && publicUid && (
        <section className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/50">
          <p className="text-xs font-medium text-emerald-900 dark:text-emerald-200">{t.uidTitle}</p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-wide text-emerald-800 dark:text-emerald-300">
            {publicUid}
          </p>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{t.uidHint}</p>
          <Link href="/hub" className="mt-3 inline-block rounded-xl bg-emerald-700 px-4 py-2 text-sm text-white">
            {t.hub}
          </Link>
        </section>
      )}

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-slate-900/80">
        <h2 className="text-sm font-semibold">{t.web}</h2>
        <input
          className="w-full rounded-lg border p-3 text-base dark:border-white/10 dark:bg-slate-950"
          placeholder={t.emailPh}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={busy}
        />
        <button
          type="button"
          className="w-full rounded-xl bg-emerald-700 py-3 text-base font-medium text-white disabled:opacity-60"
          onClick={requestLink}
          disabled={busy}
        >
          {t.send}
        </button>

        {challenge && (
          <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-white/10">
            <p className="text-sm text-slate-600 dark:text-slate-300">{t.afterSend}</p>
            <a
              href={challenge.magic_link}
              className="flex w-full items-center justify-center rounded-xl bg-emerald-600 py-3 text-base font-semibold text-white shadow-sm"
            >
              {t.oneClick}
            </a>
            <p className="text-center font-mono text-2xl font-bold tracking-[0.35em] text-emerald-800 dark:text-emerald-300">
              {challenge.login_code}
            </p>
            <p className="text-center text-xs text-slate-500">
              {isBn
                ? `${challenge.expires_in_minutes} মিনিটের মধ্যে ব্যবহার করুন`
                : `Use within ${challenge.expires_in_minutes} minutes`}
            </p>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">{t.codeLabel}</label>
            <input
              className="w-full rounded-lg border p-3 text-center font-mono text-2xl tracking-widest dark:border-white/10 dark:bg-slate-950"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              disabled={busy}
            />
            <button
              type="button"
              className="w-full rounded-xl border border-emerald-700 py-3 text-emerald-800 dark:border-emerald-500 dark:text-emerald-200"
              onClick={verifyWithCode}
              disabled={busy}
            >
              {t.codeBtn}
            </button>
          </div>
        )}
      </section>

      <section className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50/80 p-4 dark:border-sky-800 dark:bg-sky-950/40">
        <h2 className="text-sm font-semibold text-sky-900 dark:text-sky-100">{t.tgTitle}</h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">{t.tgBody}</p>
        {!hasSession && (
          <p className="text-xs text-sky-800/80 dark:text-sky-200/80">
            {isBn ? "আগে উপরে লগইন করুন।" : "Log in above first."}
          </p>
        )}
        <button
          type="button"
          className="w-full rounded-xl bg-sky-600 py-2 text-sm font-medium text-white disabled:opacity-50"
          onClick={getTelegramCode}
          disabled={!hasSession}
        >
          {t.tgBtn}
        </button>
        {tgCode && (
          <div className="rounded-lg bg-white p-3 text-center dark:bg-slate-900">
            <p className="text-xs text-slate-500">{t.tgSend}</p>
            <p className="mt-1 font-mono text-lg font-bold text-sky-800 dark:text-sky-300">/link {tgCode}</p>
          </div>
        )}
        <Link href="/hub" className="block text-center text-sm text-sky-700 underline dark:text-sky-300">
          {t.hub}
        </Link>
      </section>
    </div>
  );
}