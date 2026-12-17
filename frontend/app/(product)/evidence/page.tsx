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
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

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
    setUploading(true);
    setUploadPct(0);
    setStatus(isBn ? "আপলোড হচ্ছে…" : "Uploading…");
    await new Promise<void>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${apiUrl}/uploads/evidence`);
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) setUploadPct(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = () => {
        setUploading(false);
        if (xhr.status >= 200 && xhr.status < 300) {
          setUploadPct(100);
          setStatus(isBn ? "✓ সংরক্ষিত (এনক্রিপ্টেড)" : "✓ Saved (encrypted)");
        } else {
          setUploadPct(null);
          setStatus(xhr.responseText);
        }
        resolve();
      };
      xhr.onerror = () => {
        setUploading(false);
        setUploadPct(null);
        setStatus(isBn ? "আপলোড ব্যর্থ" : "Upload failed");
        resolve();
      };
      xhr.send(fd);
    });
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
      {uploadPct !== null && (
        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-emerald-600 transition-all" style={{ width: `${uploadPct}%` }} />
        </div>
      )}
      <button
        type="button"
        onClick={upload}
        disabled={uploading}
        className="w-full rounded-xl bg-emerald-700 py-3 text-white disabled:opacity-60"
      >
        {uploading ? (isBn ? "আপলোড…" : "Uploading…") : isBn ? "আপলোড" : "Upload"}
      </button>
      <button type="button" onClick={exportZip} className="w-full rounded-xl bg-slate-800 py-3 text-white">
        {isBn ? "ZIP এক্সপোর্ট" : "Export ZIP"}
      </button>
      {status && <p className="text-sm text-slate-600">{status}</p>}
    </div>
  );
}