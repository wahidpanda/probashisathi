"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Bot, LogIn, SendHorizontal, Sparkles, UserRound } from "lucide-react";
import { api, getToken } from "@/lib/api";
import { useLocale } from "@/components/LocaleProvider";

type Msg = {
  role: "user" | "assistant";
  text: string;
  refs?: { id: string; source?: string; title?: string }[];
};

const PROMPTS_BN = ["সৌদি যেতে এজেন্সি ৫ লাখ টাকা চাইছে — এটা কি বৈধ?", "৩ মাস বেতন পাইনি, কী করব?", "মালিক পাসপোর্ট রেখে দিয়েছে", "চুক্তিতে কী কী থাকা উচিত?"];
const PROMPTS_EN = ["Agency wants 5 lakh for Saudi — is that legal?", "Unpaid for 3 months, what do I do?", "Employer kept my passport", "What must a contract include?"];
const EMERGENCY_BN = ["আমি বিপদে আছি, সাহায্য দরকার", "মালিক আমাকে আটকে রেখেছে", "দূতাবাসের নম্বর দিন"];
const EMERGENCY_EN = ["I'm in danger, need help", "Employer is confining me", "Give me the embassy number"];

export function ChatPanel({ intent }: { intent?: string }) {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [session, setSession] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [authed, setAuthed] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!getToken()) {
      setAuthed(false);
      setHistoryLoading(false);
      return;
    }
    api<{
      messages: { role: string; content: string; law_references?: { id: string; source?: string; title?: string }[] }[];
      session?: Record<string, unknown>;
    }>("/chat/history")
      .then((data) => {
        setMessages(data.messages.map((m) => ({ role: m.role as Msg["role"], text: m.content, refs: m.law_references })));
        if (data.session) setSession(data.session);
      })
      .catch(() => undefined)
      .finally(() => setHistoryLoading(false));
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(textArg?: string) {
    const text = (textArg ?? input).trim();
    if (!text || loading) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", text }]);
    setLoading(true);
    try {
      const res = await api<{
        response_bn: string;
        session?: Record<string, unknown>;
        law_references?: { id: string; source?: string; title?: string }[];
      }>("/chat", { method: "POST", body: JSON.stringify({ text, intent, session }), timeoutMs: 90_000 });
      setSession(res.session || null);
      setMessages((m) => [...m, { role: "assistant", text: res.response_bn, refs: res.law_references || undefined }]);
    } catch (e) {
      const offline = e instanceof Error && e.message.includes("too long");
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: offline
            ? isBn
              ? "সার্ভার জাগছে — কয়েক সেকেন্ড পর আবার পাঠান।"
              : "Server is waking up — please send again in a few seconds."
            : isBn
              ? "লগইন প্রয়োজন বা সার্ভারে সমস্যা। আবার চেষ্টা করুন।"
              : "Login required or server error. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const prompts = intent === "emergency" ? (isBn ? EMERGENCY_BN : EMERGENCY_EN) : isBn ? PROMPTS_BN : PROMPTS_EN;

  return (
    <div className="card flex h-[calc(100vh-15rem)] min-h-[460px] flex-col overflow-hidden lg:h-[calc(100vh-13rem)]">
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4 md:p-6">
        {historyLoading && (
          <div className="space-y-3">
            <div className="skeleton h-12 w-2/3" />
            <div className="skeleton ml-auto h-10 w-1/2" />
            <div className="skeleton h-16 w-3/4" />
          </div>
        )}

        {!historyLoading && messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <motion.span
              className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xl shadow-emerald-500/30"
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <Sparkles className="h-8 w-8" />
            </motion.span>
            <p className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              {isBn ? "আসসালামু আলাইকুম! কীভাবে সাহায্য করতে পারি?" : "Hello! How can I help you today?"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {isBn ? "বাংলায় লিখুন — উত্তরে আইনের সূত্র দেখাব।" : "Write in Bangla or English — I cite the law in every answer."}
            </p>
            {!authed && (
              <Link href="/login" className="btn-primary mt-5">
                <LogIn className="h-4 w-4" /> {isBn ? "চ্যাট করতে লগইন করুন" : "Log in to chat"}
              </Link>
            )}
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-2.5 ${m.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                  m.role === "user"
                    ? "bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                    : "bg-gradient-to-br from-emerald-500 to-teal-600 text-white"
                }`}
              >
                {m.role === "user" ? <UserRound className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </span>
              <div className={`max-w-[82%] ${m.role === "user" ? "items-end" : ""}`}>
                <div
                  className={`whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "rounded-tr-md bg-emerald-600 text-white"
                      : "rounded-tl-md bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-100"
                  }`}
                >
                  {m.text}
                </div>
                {m.refs && m.refs.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.refs.map((r) => (
                      <span
                        key={r.id}
                        className="chip bg-emerald-50 py-1 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-900"
                        title={`${r.source ?? ""} — ${r.title ?? ""}`}
                      >
                        <BookOpen className="h-3 w-3" /> <span className="max-w-[200px] truncate">{r.title || r.id}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {loading && (
          <div className="flex gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
              <Bot className="h-4 w-4" />
            </span>
            <div className="flex items-center gap-1 rounded-2xl rounded-tl-md bg-slate-100 px-4 py-3 dark:bg-white/10">
              {[0, 1, 2].map((d) => (
                <motion.span
                  key={d}
                  className="h-2 w-2 rounded-full bg-emerald-500"
                  animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 0.8, repeat: Infinity, delay: d * 0.15 }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-100 bg-white/60 p-3 dark:border-white/5 dark:bg-transparent md:p-4">
        {messages.length < 2 && authed && (
          <div className="mb-3 flex flex-wrap gap-2">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => send(p)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              >
                {p}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <textarea
            className="input max-h-40 min-h-[48px] flex-1 resize-none"
            rows={1}
            placeholder={isBn ? "বাংলায় লিখুন… (Enter = পাঠান)" : "Type a message… (Enter to send)"}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
          <button
            type="button"
            onClick={() => send()}
            disabled={loading || !input.trim()}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-600/30 transition hover:bg-emerald-500 disabled:opacity-40"
            aria-label={isBn ? "পাঠান" : "Send"}
          >
            <SendHorizontal className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
