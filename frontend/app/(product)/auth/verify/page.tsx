"use client";

import { api } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

function VerifyInner() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const search = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"working" | "ok" | "fail">("working");
  const [detail, setDetail] = useState("");

  useEffect(() => {
    const email = search.get("email")?.trim().toLowerCase() ?? "";
    const token = search.get("token")?.trim() ?? "";
    if (!email || !token) {
      setStatus("fail");
      setDetail(isBn ? "লিংক ভাঙা। আবার লগইন লিংক পাঠান।" : "Broken link. Request a new login link.");
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await api<{ access_token: string; public_uid?: string }>("/auth/verify", {
          method: "POST",
          body: JSON.stringify({ email, token }),
        });
        if (cancelled) return;
        localStorage.setItem("access_token", res.access_token);
        setStatus("ok");
        router.replace("/account");
      } catch (e) {
        if (cancelled) return;
        setStatus("fail");
        const msg = e instanceof Error ? e.message : String(e);
        setDetail(
          msg.includes("Invalid") || msg.includes("expired")
            ? isBn
              ? "লিংক একবার ব্যবহার হয়েছে বা মেয়াদ শেষ। লগইন পেজে নতুন লিংক পাঠান, অথবা ৬ অঙ্কের কোড ব্যবহার করুন।"
              : "Link already used or expired. Request a new link or use the 6-digit code on the login page."
            : msg,
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [search, isBn, router]);

  if (status === "working") {
    return <p className="text-slate-600 dark:text-slate-300">{isBn ? "লগইন হচ্ছে…" : "Signing you in…"}</p>;
  }
  if (status === "fail") {
    return (
      <div className="space-y-3">
        <p className="text-red-600 dark:text-red-400">{isBn ? "লগইন হয়নি" : "Could not log in"}</p>
        <p className="text-sm text-slate-600 dark:text-slate-400">{detail}</p>
        <Link href="/login" className="inline-block rounded-xl bg-emerald-700 px-4 py-2 text-white">
          {isBn ? "লগইন পেজে যান" : "Go to login"}
        </Link>
      </div>
    );
  }
  return <p className="text-emerald-700">{isBn ? "সফল! হাবে যাচ্ছেন…" : "Success! Opening hub…"}</p>;
}

export default function AuthVerifyPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  return (
    <div className="mx-auto max-w-md space-y-4 py-8">
      <h1 className="text-xl font-bold">{isBn ? "লগইন যাচাই" : "Verify login"}</h1>
      <Suspense fallback={<p>{isBn ? "লোড…" : "Loading…"}</p>}>
        <VerifyInner />
      </Suspense>
    </div>
  );
}