"use client";

import { api, getToken } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Building2, CheckCircle2 } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { clearMeCache, fetchMe } from "@/lib/auth-session";
import { PageHeader, Spinner } from "@/components/ui";

type Ngo = { id: string; name: string; slug: string; description: string | null };

export default function OnboardingNgoPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const router = useRouter();
  const [ngos, setNgos] = useState<Ngo[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    fetchMe().then((me) => {
      if (me?.role === "ngo") router.replace("/ngo");
      else if (me && !me.needs_ngo_selection) router.replace("/hub");
    });
    api<Ngo[]>("/auth/ngos")
      .then(setNgos)
      .catch(() => setError(isBn ? "এনজিও তালিকা লোড হয়নি" : "Could not load NGOs"))
      .finally(() => setLoading(false));
  }, [isBn, router]);

  async function confirm() {
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      await api("/auth/join-ngo", { method: "POST", body: JSON.stringify({ ngo_id: selected }) });
      clearMeCache();
      router.replace("/hub");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        icon={Building2}
        title={isBn ? "আপনার এনজিও বেছে নিন" : "Choose your NGO"}
        subtitle={isBn ? "আপনার অভিযোগ, চ্যাট ও ফাইল এই এনজিও দেখবে ও ব্যবস্থা নেবে" : "This NGO will see your complaints, chats and files to help you"}
      />
      {error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {loading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-24" />)}
        {ngos.map((n, i) => {
          const active = selected === n.id;
          return (
            <motion.button
              key={n.id}
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              onClick={() => setSelected(n.id)}
              className={`card relative flex gap-3 p-4 text-left transition ${active ? "border-emerald-500 ring-4 ring-emerald-500/15" : "card-hover"}`}
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${active ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500 dark:bg-white/5"}`}>
                <Building2 className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-bold text-slate-900 dark:text-white">{n.name}</span>
                {n.description && <span className="mt-0.5 line-clamp-2 block text-xs text-slate-500">{n.description}</span>}
              </span>
              {active && <CheckCircle2 className="absolute right-3 top-3 h-5 w-5 text-emerald-600" />}
            </motion.button>
          );
        })}
      </div>
      <button type="button" disabled={!selected || busy} onClick={confirm} className="btn-primary mt-6 w-full py-3 text-base">
        {busy ? <Spinner /> : null} {isBn ? "চালিয়ে যান" : "Continue"} <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}
