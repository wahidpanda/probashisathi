"use client";

import { api } from "@/lib/api";
import { useEffect, useState } from "react";

export default function ComplaintPage() {
  const [items, setItems] = useState<{ id: string; status: string; draft_md?: string }[]>([]);

  useEffect(() => {
    api<typeof items>("/complaints/").then(setItems).catch(() => setItems([]));
  }, []);

  async function approve(id: string) {
    await api(`/complaints/${id}/approve`, { method: "POST", body: JSON.stringify({ approved: true }) });
    setItems(await api("/complaints/"));
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">অভিযোগ</h1>
      {items.length === 0 && <p className="text-sm">চ্যাট থেকে অভিযোগ খসড়া তৈরি করুন।</p>}
      {items.map((c) => (
        <article key={c.id} className="rounded-xl border bg-white p-3">
          <p className="text-xs text-slate-500">{c.status}</p>
          <pre className="mt-2 whitespace-pre-wrap text-sm">{c.draft_md}</pre>
          {c.status === "pending_review" && (
            <button type="button" className="mt-2 text-emerald-700 underline" onClick={() => approve(c.id)}>
              অনুমোদন
            </button>
          )}
        </article>
      ))}
    </div>
  );
}