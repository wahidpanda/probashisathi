"use client";

import { api } from "@/lib/api";
import { clearMeCache } from "@/lib/auth-session";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building2 } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { PageHeader, Spinner } from "@/components/ui";

export default function NgoRegisterPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError("");
    setBusy(true);
    try {
      const res = await api<{ access_token: string }>("/auth/ngo/register-organization", {
        method: "POST",
        body: JSON.stringify({ organization_name: name, email, password, description: description || null }),
      });
      localStorage.setItem("access_token", res.access_token);
      clearMeCache();
      router.push("/ngo");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader
        icon={Building2}
        tone="slate"
        title={isBn ? "এনজিও নিবন্ধন" : "Register your NGO"}
        subtitle={isBn ? "কর্মীরা সাইনআপের সময় আপনার প্রতিষ্ঠান বেছে নিতে পারবে" : "Workers will be able to choose your organisation at signup"}
      />
      <div className="card space-y-4 p-6">
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
        <div>
          <label className="label">{isBn ? "প্রতিষ্ঠানের নাম" : "Organisation name"}</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label">{isBn ? "সংক্ষিপ্ত বিবরণ" : "Short description"}</label>
          <textarea className="input" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label">{isBn ? "পাসওয়ার্ড" : "Password"}</label>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
        </div>
        <button type="button" onClick={submit} disabled={busy || !name || !email || !password} className="btn-dark w-full py-3">
          {busy && <Spinner />} {isBn ? "অ্যাকাউন্ট তৈরি করুন" : "Create account"}
        </button>
        <Link href="/ngo" className="block text-center text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400">
          {isBn ? "ইতিমধ্যে অ্যাকাউন্ট আছে? লগইন" : "Already registered? Sign in"}
        </Link>
      </div>
    </div>
  );
}
