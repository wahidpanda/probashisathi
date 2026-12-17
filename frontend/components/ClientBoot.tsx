"use client";

import { useEffect } from "react";
import { warmApi } from "@/lib/api";
import { captureInstallPrompt } from "@/components/InstallApp";

export function ClientBoot() {
  useEffect(() => {
    warmApi();
    captureInstallPrompt();
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }
  }, []);
  return null;
}
