"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, PlusSquare, Share, X } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { BrandLogo } from "@/components/BrandLogo";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Must run as early as possible: Chrome fires beforeinstallprompt once, shortly after load. */
export function captureInstallPrompt() {
  if (typeof window === "undefined" || (window as unknown as { __psInstall?: boolean }).__psInstall) return;
  (window as unknown as { __psInstall?: boolean }).__psInstall = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

export function InstallAppButton({ compact = false }: { compact?: boolean }) {
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const prompt = useSyncExternalStore(subscribe, () => deferred, () => null);
  const [mode, setMode] = useState<"hidden" | "prompt" | "ios">("hidden");
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    captureInstallPrompt();
    if (isStandalone()) setMode("hidden");
    else if (prompt) setMode("prompt");
    else if (isIos()) setMode("ios");
    else setMode("hidden");
  }, [prompt]);

  if (mode === "hidden") return null;

  async function onClick() {
    if (mode === "ios") {
      setSheet(true);
      return;
    }
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice.catch(() => undefined);
    deferred = null;
    notify();
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-3 text-xs font-bold text-white shadow-md shadow-sky-500/30 transition hover:brightness-110 ${compact ? "" : "sm:px-4 sm:text-sm"}`}
        aria-label={isBn ? "অ্যাপ ইনস্টল করুন" : "Install app"}
      >
        <Download className="h-4 w-4" />
        <span className={compact ? "hidden sm:inline" : ""}>{isBn ? "ইনস্টল" : "Install"}</span>
      </button>

      <AnimatePresence>
        {sheet && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/50 p-3 backdrop-blur-sm sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSheet(false)}
          >
            <motion.div
              className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl dark:bg-slate-900"
              initial={{ y: 60 }}
              animate={{ y: 0 }}
              exit={{ y: 60 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <BrandLogo size={44} />
                  <div>
                    <p className="font-extrabold text-slate-900 dark:text-white">{isBn ? "আইফোনে ইনস্টল করুন" : "Install on iPhone"}</p>
                    <p className="text-xs text-slate-500">{isBn ? "Safari থেকে ২ ধাপে" : "Two steps in Safari"}</p>
                  </div>
                </div>
                <button type="button" onClick={() => setSheet(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-200">
                <li className="flex items-center gap-3 rounded-2xl bg-sky-50 p-3 dark:bg-sky-500/10">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sky-600 shadow dark:bg-slate-800">
                    <Share className="h-5 w-5" />
                  </span>
                  {isBn ? "নিচের Share বাটনে চাপুন" : "Tap the Share button"}
                </li>
                <li className="flex items-center gap-3 rounded-2xl bg-sky-50 p-3 dark:bg-sky-500/10">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-sky-600 shadow dark:bg-slate-800">
                    <PlusSquare className="h-5 w-5" />
                  </span>
                  {isBn ? "“Add to Home Screen” বেছে নিন" : "Choose “Add to Home Screen”"}
                </li>
              </ol>
              <p className="mt-4 text-center text-[11px] text-slate-500">
                {isBn ? "Chrome বা অন্য ব্রাউজারে থাকলে আগে Safari-তে খুলুন" : "If you are in Chrome, open this page in Safari first"}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
