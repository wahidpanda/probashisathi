"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

type Msg = {
  role: "user" | "assistant";
  text: string;
  refs?: { id: string; source?: string; title?: string }[];
};

export function ChatPanel({ intent }: { intent?: string }) {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [session, setSession] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);

  async function send() {
    if (!input.trim()) return;
    const text = input;
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    setLoading(true);
    try {
      const res = await api<{
        response_bn: string;
        session?: Record<string, unknown>;
        law_references?: { id: string; source?: string; title?: string }[];
      }>("/chat", {
        method: "POST",
        body: JSON.stringify({ text, intent, session }),
      });
      setSession(res.session || null);
      setMessages((m) => [
        ...m,
        { role: "assistant", text: res.response_bn, refs: res.law_references || undefined },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: isBn
            ? "লগইন প্রয়োজন বা সার্ভার অফলাইন। /login থেকে ইমেইল ম্যাজিক লিংক নিন।"
            : "Login required or server offline. Use /login for magic link.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="min-h-[240px] space-y-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-slate-900/80">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
            <span
              className={`inline-block max-w-[95%] rounded-lg px-3 py-2 text-sm ${
                m.role === "user"
                  ? "bg-emerald-100 text-slate-900 dark:bg-emerald-900/50 dark:text-emerald-50"
                  : "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
              }`}
            >
              {m.text}
            </span>
            {m.refs && m.refs.length > 0 && (
              <ul className="mt-2 space-y-1 text-left text-[10px] text-slate-500 dark:text-slate-400">
                {m.refs.map((r) => (
                  <li key={r.id} className="rounded border border-emerald-200/60 bg-emerald-50/80 px-2 py-1 dark:border-emerald-800 dark:bg-emerald-950/40">
                    [{r.id}] {r.source} — {r.title}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      <textarea
        className="w-full rounded-lg border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-slate-900 dark:text-white"
        rows={3}
        placeholder={isBn ? "বাংলায় লিখুন… (আইন জিজ্ঞাসা করতে পারেন)" : "Write in Bangla or English…"}
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <button
        type="button"
        onClick={send}
        disabled={loading}
        className="rounded-xl bg-emerald-700 px-4 py-3 font-medium text-white disabled:opacity-50 dark:bg-emerald-600"
      >
        {loading ? "..." : isBn ? "পাঠান" : "Send"}
      </button>
    </div>
  );
}