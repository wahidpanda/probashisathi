"use client";

import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { getToken } from "@/lib/api";
import { fetchMe } from "@/lib/auth-session";

type Ngo = { id: string; name: string; slug: string; description: string | null };

export default function OnboardingNgoPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const router = useRouter();
  const [ngos, setNgos] = useState<Ngo[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    fetchMe().then((me) => {
      if (me && !me.needs_ngo_selection && me.role === "worker") {
        router.replace("/hub");
      }
      if (me?.role === "ngo") {
        router.replace("/ngo");
      }
    });
    api<Ngo[]>("/auth/ngos")
      .then(setNgos)
      .catch(() => setError(isBn ? "এনজিও তালিকা লোড হয়নি" : "Could not load NGOs"));
  }, [isBn, router]);

  async function confirm() {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      await api("/auth/join-ngo", {
        method: "POST",
        body: JSON.stringify({ ngo_id: selected }),
      });
      router.replace("/hub");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-xl font-bold text-emerald-950 dark:text-emerald-100">
        {isBn ? "আপনার এনজিও বেছে নিন" : "Choose your NGO"}
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        {isBn
          ? "আপনার অভিযোগ, চ্যাট ও ফাইল এই এনজিওর পোর্টালে দেখা যাবে — যেন তারা সাহায্য ও অ্যাকশন নিতে পারে।"
          : "Your complaints, chat, and uploads are visible to this NGO so they can help and take action."}
      </p>
      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40">
          {error}
        </p>
      )}
      <ul className="space-y-3">
        {ngos.map((n) => (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => setSelected(n.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                selected === n.id
                  ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500 dark:bg-emerald-950/40"
                  : "border-slate-200 bg-white dark:border-white/10 dark:bg-slate-900/80"
              }`}
            >
              <p className="font-semibold text-emerald-900 dark:text-emerald-200">{n.name}</p>
              {n.description && (
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{n.description}</p>
              )}
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        disabled={!selected || busy}
        onClick={confirm}
        className="w-full rounded-xl bg-emerald-700 py-3 font-medium text-white disabled:opacity-50"
      >
        {busy ? "…" : isBn ? "চালিয়ে যান" : "Continue"}
      </button>
    </div>
  );
}