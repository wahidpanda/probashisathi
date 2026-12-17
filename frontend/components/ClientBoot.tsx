"use client";

import { useEffect } from "react";
import { warmApi } from "@/lib/api";

export function ClientBoot() {
  useEffect(() => {
    warmApi();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
    }
    if ("caches" in window) {
      caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
    }
  }, []);
  return null;
}
