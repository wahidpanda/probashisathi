"use client";

import { api } from "@/lib/api";
import { useEffect, useState } from "react";

export default function WagePage() {
  const [rows, setRows] = useState<{ period: string; expected: number; received: number }[]>([]);
  const [period, setPeriod] = useState("");
  const [expected, setExpected] = useState("");
  const [received, setReceived] = useState("");

  useEffect(() => {
    api<typeof rows>("/cases/wage").then(setRows).catch(() => setRows([]));
  }, []);

  async function add() {
    await api(
      `/cases/wage?period=${encodeURIComponent(period)}&expected=${expected}&received=${received}`,
      { method: "POST" }
    );
    setRows(await api("/cases/wage"));
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">মজুরি রেকর্ড</h1>
      <ul className="space-y-2 text-sm">
        {rows.map((r, i) => (
          <li key={i} className="rounded border bg-white p-2">
            {r.period}: প্রত্যাশিত {r.expected} · পেয়েছেন {r.received}
          </li>
        ))}
      </ul>
      <div className="grid gap-2 rounded-xl border bg-white p-3">
        <input className="border p-2" placeholder="পিরিয়ড (যেমন ২০২৬-০১)" value={period} onChange={(e) => setPeriod(e.target.value)} />
        <input className="border p-2" placeholder="প্রত্যাশিত" value={expected} onChange={(e) => setExpected(e.target.value)} />
        <input className="border p-2" placeholder="পেয়েছেন" value={received} onChange={(e) => setReceived(e.target.value)} />
        <button type="button" className="rounded bg-emerald-700 py-2 text-white" onClick={add}>
          সংরক্ষণ
        </button>
      </div>
    </div>
  );
}