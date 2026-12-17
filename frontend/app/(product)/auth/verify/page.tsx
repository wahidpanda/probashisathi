"use client";

import { api } from "@/lib/api";
import { clearMeCache } from "@/lib/auth-session";
import { useLocale } from "@/components/LocaleProvider";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CheckCircle2, ShieldX } from "lucide-react";
import { Spinner } from "@/components/ui";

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
        const res = await api<{ access_token: string; needs_ngo_selection?: boolean }>("/auth/verify", {
          method: "POST",
          body: JSON.stringify({ email, token }),
        });
        if (cancelled) return;
        localStorage.setItem("access_token", res.access_token);
        clearMeCache();
        setStatus("ok");
        router.replace(res.needs_ngo_selection ? "/onboarding/ngo" : "/hub");
      } catch (e) {
        if (cancelled) return;
        setStatus("fail");
        const msg = e instanceof Error ? e.message : String(e);
        setDetail(
          msg.includes("Invalid") || msg.includes("expired")
            ? isBn
              ? "লিংক একবার ব্যবহার হয়েছে বা মেয়াদ শেষ। লগইন পেজে নতুন কোড নিন।"
              : "Link already used or expired. Request a new code on the login page."
            : msg
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [search, isBn, router]);

  if (status === "working") {
    return (
      <p className="flex items-center justify-center gap-2 text-slate-600 dark:text-slate-300">
        <Spinner /> {isBn ? "লগইন হচ্ছে…" : "Signing you in…"}
      </p>
    );
  }
  if (status === "fail") {
    return (
      <div className="space-y-4 text-center">
        <ShieldX className="mx-auto h-12 w-12 text-red-500" />
        <p className="font-bold text-red-600 dark:text-red-400">{isBn ? "লগইন হয়নি" : "Could not sign in"}</p>
        <p className="text-sm text-slate-600 dark:text-slate-400">{detail}</p>
        <Link href="/login" className="btn-primary">
          {isBn ? "লগইন পেজে যান" : "Go to login"}
        </Link>
      </div>
    );
  }
  return (
    <p className="flex items-center justify-center gap-2 font-semibold text-emerald-700">
      <CheckCircle2 className="h-5 w-5" /> {isBn ? "সফল! হাবে যাচ্ছেন…" : "Success! Opening hub…"}
    </p>
  );
}

export default function AuthVerifyPage() {
  return (
    <div className="card mx-auto mt-10 max-w-md p-8">
      <Suspense fallback={<Spinner />}>
        <VerifyInner />
      </Suspense>
    </div>
  );
}
