"use client";

import { useLocale } from "@/components/LocaleProvider";
import { getToken } from "@/lib/api";
import { useClientSession } from "@/lib/auth-session";
import Link from "next/link";
import { useState } from "react";

export default function EvidencePage() {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const hasSession = useClientSession();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001";
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");

  function exportZip() {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setStatus(isBn ? "লগইন করুন" : "Please log in");
      return;
    }
    fetch(`${apiUrl}/cases/evidence/export`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.blob())
      .then((b) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(b);
        a.download = "evidence.zip";
        a.click();
      });
  }

  async function upload() {
    const token = getToken();
    if (!token || !file) {
      setStatus(isBn ? "ফাইল ও লগইন দরকার" : "Need file and login");
      return;
    }
    const fd = new FormData();
    fd.append("file", file);
    fd.append("file_type", file.type || "document");
    setStatus(isBn ? "আপলোড হচ্ছে…" : "Uploading…");
    const res = await fetch(`${apiUrl}/uploads/evidence`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    setStatus(res.ok ? (isBn ? "সংরক্ষিত (এনক্রিপ্টেড)" : "Saved (encrypted)") : await res.text());
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{isBn ? "প্রমাণ সংগ্রহ" : "Evidence vault"}</h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        {isBn ? "চুক্তি ও কাগজ এনক্রিপ্টেড স্টোরে যায়।" : "Documents are stored encrypted."}
      </p>
      {!hasSession && (
        <p className="text-sm text-amber-700">
          <Link href="/login" className="underline">
            {isBn ? "লগইন করুন" : "Log in"}
          </Link>{" "}
          {isBn ? "আপলোডের আগে।" : "before uploading."}
        </p>
      )}
      <input
        type="file"
        accept="image/*,.pdf"
        className="block w-full text-sm"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <button type="button" onClick={upload} className="w-full rounded-xl bg-emerald-700 py-3 text-white">
        {isBn ? "আপলোড" : "Upload"}
      </button>
      <button type="button" onClick={exportZip} className="w-full rounded-xl bg-slate-800 py-3 text-white">
        {isBn ? "ZIP এক্সপোর্ট" : "Export ZIP"}
      </button>
      {status && <p className="text-sm text-slate-600">{status}</p>}
    </div>
  );
}