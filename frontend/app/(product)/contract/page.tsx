"use client";

import { api } from "@/lib/api";
import { useState } from "react";

export default function ContractPage() {
  const [result, setResult] = useState<Record<string, unknown> | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const fd = new FormData();
    fd.append("file", f);
    const token = localStorage.getItem("access_token");
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/uploads/contract`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    setResult(await res.json());
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">চুক্তি আপলোড</h1>
      <input type="file" accept="image/*,application/pdf" onChange={onFile} />
      {result && (
        <pre className="overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-green-100">
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </div>
  );
}