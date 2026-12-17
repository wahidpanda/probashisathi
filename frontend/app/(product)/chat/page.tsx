"use client";

import { MessageCircle } from "lucide-react";
import { ChatPanel } from "@/components/ChatPanel";
import { useLocale } from "@/components/LocaleProvider";
import { PageHeader } from "@/components/ui";

export default function ChatPage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  return (
    <div>
      <PageHeader
        icon={MessageCircle}
        title={isBn ? "AI সহকারী" : "AI assistant"}
        subtitle={isBn ? "ওয়েব ও টেলিগ্রামে একই চ্যাট ইতিহাস" : "Same history on web and Telegram"}
      />
      <ChatPanel />
    </div>
  );
}
