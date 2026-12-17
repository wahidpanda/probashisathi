"use client";

import { api } from "@/lib/api";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLocale } from "@/components/LocaleProvider";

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
        body: JSON.stringify({
          organization_name: name,
          email,
          password,
          description: description || null,
        }),
      });
      localStorage.setItem("access_token", res.access_token);
      router.push("/ngo");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-5">
      <h1 className="text-xl font-bold">{isBn ? "এনজিও রেজিস্ট্রেশন" : "NGO registration"}</h1>
      <p className="text-sm text-slate-600">
        {isBn
          ? "আপনার প্রতিষ্ঠান ডাটাবেসে যুক্ত হবে। কর্মীরা অ্যাকাউন্ট খুলতে গেলে আপনার নাম বেছে নিতে পারবে।"
          : "Your organization will be listed for workers to select at signup."}
      </p>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <input
        className="w-full rounded-xl border p-3 dark:border-white/10 dark:bg-slate-900"
        placeholder={isBn ? "প্রতিষ্ঠানের নাম" : "Organization name"}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <textarea
        className="w-full rounded-xl border p-3 dark:border-white/10 dark:bg-slate-900"
        rows={2}
        placeholder={isBn ? "সংক্ষিপ্ত বিবরণ" : "Short description"}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <input
        className="w-full rounded-xl border p-3 dark:border-white/10 dark:bg-slate-900"
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        className="w-full rounded-xl border p-3 dark:border-white/10 dark:bg-slate-900"
        type="password"
        placeholder={isBn ? "পাসওয়ার্ড" : "Password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button
        type="button"
        onClick={submit}
        disabled={busy}
        className="w-full rounded-xl bg-slate-900 py-3 text-white disabled:opacity-50"
      >
        {isBn ? "অ্যাকাউন্ট তৈরি" : "Create account"}
      </button>
      <Link href="/ngo" className="block text-center text-sm text-emerald-700 underline">
        {isBn ? "ইতিমধ্যে অ্যাকাউন্ট আছে?" : "Already registered? Dashboard login"}
      </Link>
    </div>
  );
}