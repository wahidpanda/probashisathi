"use client";

import { ChatPanel } from "@/components/ChatPanel";
import { useLocale } from "@/components/LocaleProvider";

export default function ChatPage() {
  const { t } = useLocale();
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold text-emerald-950">{t.chat}</h1>
      <ChatPanel />
    </div>
  );
}