"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertOctagon,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileWarning,
  Info,
  Landmark,
  Search,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { api, getToken } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";
import { PageHeader, Spinner } from "@/components/ui";

type Source = { title: string; url: string };
type Country = {
  code: string;
  name_en: string;
  name_bn: string;
  max_bdt: number;
  order: string;
  sources: string[];
  special_bn?: string | null;
  special_en?: string | null;
};
type CostTable = { version: string; notes_bn: string; notes_en: string; sources: Record<string, Source>; countries: Country[] };
type FairCost = {
  country: { code: string; name_en: string; name_bn: string };
  max_bdt: number;
  amount_bdt: number | null;
  verdict: "within" | "slightly_over" | "over" | "info";
  excess_bdt: number | null;
  ratio: number | null;
  order: string;
  special_bn?: string | null;
  special_en?: string | null;
  sources: Source[];
};
type AgencyReport = {
  query: string;
  license: string | null;
  names: string[];
  total_complaints: number;
  affected_workers: number;
  by_status: Record<string, number>;
  by_issue: Record<string, number>;
  last_complaint_at: string | null;
  risk: "no_record" | "caution" | "high";
  verify_url: string;
};

const ISSUE_LABEL: Record<string, [string, string]> = {
  unpaid_wage: ["বকেয়া মজুরি", "Unpaid wages"],
  illegal_fee: ["অবৈধ ফি", "Illegal fee"],
  contract_breach: ["চুক্তি ভঙ্গ", "Contract breach"],
  harassment: ["হয়রানি", "Harassment"],
  other: ["অন্যান্য", "Other"],
};

function taka(n: number | null | undefined, isBn: boolean) {
  if (n == null) return "—";
  return `৳${n.toLocaleString(isBn ? "bn-BD" : "en-IN")}`;
}

function parseAmount(raw: string): number | null {
  const ascii = raw.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).toLowerCase();
  const m = ascii.match(/(\d+(?:[.,]\d+)*)\s*(লাখ|লক্ষ|lakh|lac|হাজার|k|thousand)?/);
  if (!m) return null;
  const n = parseFloat(m[1].replace(/,/g, ""));
  if (Number.isNaN(n)) return null;
  const unit = m[2];
  if (unit && /লাখ|লক্ষ|lakh|lac/.test(unit)) return Math.round(n * 100_000);
  if (unit) return Math.round(n * 1000);
  return Math.round(n);
}

export default function CheckPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const [table, setTable] = useState<CostTable | null>(null);
  const [country, setCountry] = useState("SA");
  const [amountRaw, setAmountRaw] = useState("");
  const [domestic, setDomestic] = useState(false);
  const [result, setResult] = useState<FairCost | null>(null);
  const [checking, setChecking] = useState(false);
  const [q, setQ] = useState("");
  const [agency, setAgency] = useState<AgencyReport | null>(null);
  const [agencyBusy, setAgencyBusy] = useState(false);
  const [agencyErr, setAgencyErr] = useState("");
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    setAuthed(!!getToken());
    api<CostTable>("/checks/costs").then(setTable).catch(() => undefined);
    const initial = new URLSearchParams(window.location.search).get("q");
    if (initial) {
      setQ(initial);
      if (getToken()) lookupAgency(initial);
    }
  }, []);

  const amount = useMemo(() => parseAmount(amountRaw), [amountRaw]);

  async function checkCost() {
    setChecking(true);
    try {
      setResult(
        await api<FairCost>("/checks/fair-cost", {
          method: "POST",
          body: JSON.stringify({ country, amount_bdt: amount, female_domestic: domestic }),
        })
      );
    } finally {
      setChecking(false);
    }
  }

  async function lookupAgency(query = q) {
    if (query.trim().length < 2) return;
    setAgencyBusy(true);
    setAgencyErr("");
    try {
      setAgency(await api<AgencyReport>(`/checks/agency?q=${encodeURIComponent(query.trim())}`));
    } catch (e) {
      setAgencyErr(e instanceof Error ? e.message : String(e));
    } finally {
      setAgencyBusy(false);
    }
  }

  const barMax = result ? Math.max(result.max_bdt, result.amount_bdt ?? 0, 1) : 1;
  const verdictMeta = result
    ? {
        within: { icon: CheckCircle2, cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-500/10 dark:text-emerald-300", bn: "সরকারি সীমার মধ্যে", en: "Within the government cap" },
        slightly_over: { icon: TriangleAlert, cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-500/10 dark:text-amber-300", bn: "সীমার চেয়ে সামান্য বেশি", en: "Slightly above the cap" },
        over: { icon: AlertOctagon, cls: "border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-300", bn: "সরকারি সীমার চেয়ে অনেক বেশি", en: "Far above the cap" },
        info: { icon: Info, cls: "border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200", bn: "সরকারি সর্বোচ্চ খরচ", en: "Government maximum" },
      }[result.verdict]
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ShieldCheck}
        tone="sky"
        title={isBn ? "এজেন্সি ও খরচ যাচাই" : "Agency & fee check"}
        subtitle={isBn ? "টাকা দেওয়ার আগে সরকারি খরচ আর এজেন্সির রেকর্ড মিলিয়ে নিন" : "Before you pay, compare with the government cap and the agency's record"}
      />

      <div className="grid items-start gap-5 lg:grid-cols-2">
        {/* Fair cost */}
        <section className="card space-y-4 p-5">
          <p className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Landmark className="h-5 w-5 text-indigo-600" /> {isBn ? "ন্যায্য খরচ যাচাই" : "Fair cost check"}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">{isBn ? "কোন দেশে যাচ্ছেন" : "Destination"}</label>
              <select className="input" value={country} onChange={(e) => setCountry(e.target.value)}>
                {(table?.countries ?? []).map((c) => (
                  <option key={c.code} value={c.code}>
                    {isBn ? c.name_bn : c.name_en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">{isBn ? "এজেন্সি কত চাইছে" : "Amount asked"}</label>
              <input
                className="input"
                inputMode="decimal"
                value={amountRaw}
                onChange={(e) => setAmountRaw(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && checkCost()}
                placeholder={isBn ? "যেমন: ৫ লাখ বা 500000" : "e.g. 5 lakh or 500000"}
              />
            </div>
          </div>
          {country === "SA" && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={domestic} onChange={(e) => setDomestic(e.target.checked)} />
              {isBn ? "আমি নারী গৃহকর্মী হিসেবে যাচ্ছি" : "I am going as a female domestic worker"}
            </label>
          )}
          <button type="button" onClick={checkCost} disabled={checking || !table} className="btn-primary w-full py-3">
            {checking ? <Spinner /> : <ShieldCheck className="h-4 w-4" />} {isBn ? "যাচাই করুন" : "Check"}
          </button>

          <AnimatePresence mode="wait">
            {result && verdictMeta && (
              <motion.div key={`${result.country.code}-${result.amount_bdt}-${result.max_bdt}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
                <div className={`flex items-start gap-3 rounded-2xl border p-4 ${verdictMeta.cls}`}>
                  <verdictMeta.icon className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-bold">{isBn ? verdictMeta.bn : verdictMeta.en}</p>
                    {result.excess_bdt ? (
                      <p className="mt-0.5 text-sm">
                        {isBn ? `${taka(result.excess_bdt, true)} বেশি চাওয়া হচ্ছে` : `${taka(result.excess_bdt, false)} more than allowed`}
                        {result.ratio ? ` (${result.ratio}×)` : ""}
                      </p>
                    ) : null}
                    {(isBn ? result.special_bn : result.special_en) && <p className="mt-1 text-xs opacity-90">{isBn ? result.special_bn : result.special_en}</p>}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {[
                    { label: isBn ? "সরকারি সর্বোচ্চ" : "Government cap", value: result.max_bdt, cls: "bg-emerald-500" },
                    ...(result.amount_bdt != null
                      ? [{ label: isBn ? "এজেন্সি চাইছে" : "Agency asks", value: result.amount_bdt, cls: result.verdict === "within" ? "bg-emerald-500" : result.verdict === "slightly_over" ? "bg-amber-500" : "bg-red-500" }]
                      : []),
                  ].map((row) => (
                    <div key={row.label}>
                      <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <span>{row.label}</span>
                        <span className="tabular-nums">{taka(row.value, isBn)}</span>
                      </div>
                      <div className="mt-1 h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                        <motion.div className={`h-full rounded-full ${row.cls}`} initial={{ width: 0 }} animate={{ width: `${Math.max(2, (row.value / barMax) * 100)}%` }} transition={{ duration: 0.7 }} />
                      </div>
                    </div>
                  ))}
                </div>

                {result.verdict !== "within" && result.verdict !== "info" && (
                  <Link href="/complaint" className="btn-outline w-full py-2.5 text-sm">
                    <FileWarning className="h-4 w-4" /> {isBn ? "'অবৈধ ফি' অভিযোগ করুন" : "File an 'illegal fee' complaint"}
                  </Link>
                )}

                <div className="rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500 dark:bg-white/5">
                  <p className="font-bold text-slate-600 dark:text-slate-300">
                    {isBn ? "উৎস" : "Sources"} · {isBn ? "আদেশ" : "order"} {result.order}
                  </p>
                  <ul className="mt-1 space-y-0.5">
                    {result.sources.map((s) => (
                      <li key={s.url}>
                        <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-indigo-600 hover:underline">
                          {s.title} <ExternalLink className="h-3 w-3" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Agency */}
        <section className="card space-y-4 p-5">
          <p className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Building2 className="h-5 w-5 text-indigo-600" /> {isBn ? "এজেন্সি যাচাই" : "Agency check"}
          </p>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input pl-9"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && lookupAgency()}
                placeholder={isBn ? "RL নম্বর বা এজেন্সির নাম" : "RL number or agency name"}
              />
            </div>
            <button type="button" className="btn-dark px-4" disabled={agencyBusy || !authed} onClick={() => lookupAgency()}>
              {agencyBusy ? <Spinner /> : <Search className="h-4 w-4" />}
            </button>
          </div>
          {!authed && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
              {isBn ? "এজেন্সির অভিযোগ রেকর্ড দেখতে " : "Log in to see the agency's complaint record. "}
              <Link href="/login" className="font-bold underline">
                {isBn ? "লগইন করুন" : "Log in"}
              </Link>
            </p>
          )}
          {agencyErr && <p className="text-xs text-red-600">{agencyErr}</p>}

          <AnimatePresence mode="wait">
            {agency && (
              <motion.div key={agency.query} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-3">
                <div
                  className={`rounded-2xl border p-4 ${
                    agency.risk === "high"
                      ? "border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-500/10"
                      : agency.risk === "caution"
                        ? "border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-500/10"
                        : "border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/5"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-900 dark:text-white">
                      {agency.names[0] || agency.query} {agency.license && <span className="font-mono text-sm text-slate-500">· {agency.license}</span>}
                    </p>
                    <span
                      className={`chip ${
                        agency.risk === "high" ? "bg-red-600 text-white" : agency.risk === "caution" ? "bg-amber-500 text-white" : "bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-200"
                      }`}
                    >
                      {agency.risk === "high" ? (isBn ? "উচ্চ ঝুঁকি" : "High risk") : agency.risk === "caution" ? (isBn ? "সতর্কতা" : "Caution") : isBn ? "রেকর্ড নেই" : "No record"}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-white/80 p-2.5 text-center dark:bg-slate-900/60">
                      <p className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">{agency.total_complaints}</p>
                      <p className="text-[11px] text-slate-500">{isBn ? "অভিযোগ" : "Complaints"}</p>
                    </div>
                    <div className="rounded-xl bg-white/80 p-2.5 text-center dark:bg-slate-900/60">
                      <p className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">{agency.affected_workers}</p>
                      <p className="text-[11px] text-slate-500">{isBn ? "ক্ষতিগ্রস্ত কর্মী" : "Workers affected"}</p>
                    </div>
                  </div>
                  {Object.keys(agency.by_issue).length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {Object.entries(agency.by_issue).map(([k, n]) => (
                        <span key={k} className="chip bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10">
                          {(ISSUE_LABEL[k] ?? [k, k])[isBn ? 0 : 1]} · {n}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  {isBn
                    ? "এটা শুধু ProbashiSathi-তে জমা পড়া অভিযোগের হিসাব। রেকর্ড না থাকা মানে এজেন্সি বৈধ — তা নয়। লাইসেন্স অবশ্যই BMET-এ যাচাই করুন।"
                    : "Counts only complaints filed on ProbashiSathi. No record does not mean the agency is licensed — always verify on BMET."}
                </p>
                <a href={agency.verify_url} target="_blank" rel="noreferrer" className="btn-outline w-full py-2.5 text-sm">
                  <ExternalLink className="h-4 w-4" /> {isBn ? "BMET-এ লাইসেন্স যাচাই" : "Verify licence on BMET"}
                </a>
              </motion.div>
            )}
          </AnimatePresence>
          {!agency && authed && (
            <ul className="space-y-2 text-xs text-slate-500">
              {(isBn
                ? ["চুক্তি বা রসিদে থাকা RL নম্বর লিখুন (যেমন RL-1234)", "অন্য কর্মীরা এই এজেন্সির বিরুদ্ধে অভিযোগ করেছে কি না দেখুন", "টাকা দেওয়ার আগে BMET-এ লাইসেন্স যাচাই করুন"]
                : ["Enter the RL number from the contract or receipt (e.g. RL-1234)", "See whether other workers have complained about this agency", "Verify the licence on BMET before paying"]
              ).map((t) => (
                <li key={t} className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-500" /> {t}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {table && (
        <section className="card p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{isBn ? "দেশভিত্তিক সরকারি সর্বোচ্চ খরচ" : "Government cap by country"}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {table.countries.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => {
                  setCountry(c.code);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`rounded-xl border p-2.5 text-left transition hover:border-indigo-300 ${country === c.code ? "border-indigo-400 bg-indigo-50 dark:bg-indigo-500/10" : "border-slate-200 dark:border-white/10"}`}
              >
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{isBn ? c.name_bn : c.name_en}</p>
                <p className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">{taka(c.max_bdt, isBn)}</p>
              </button>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-slate-500">{isBn ? table.notes_bn : table.notes_en}</p>
        </section>
      )}
    </div>
  );
}
