import { useEffect, useState } from "react";
import { api, getToken } from "@/lib/api";

/** Avoid hydration mismatch: session is false until after mount. */
export function useClientSession() {
  const [hasSession, setHasSession] = useState(false);
  useEffect(() => {
    setHasSession(!!getToken());
  }, []);
  return hasSession;
}

export type UserMe = {
  id: string;
  email: string | null;
  public_uid: string | null;
  display_name: string | null;
  telegram_linked: boolean;
  language: string;
  telegram_bot_username: string | null;
  role: string;
  ngo_organization_id: string | null;
  ngo_name: string | null;
  needs_ngo_selection: boolean;
};

let meCache: { token: string; promise: Promise<UserMe | null> } | null = null;

export function clearMeCache() {
  meCache = null;
}

export function logout() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("access_token");
    clearMeCache();
    window.location.href = "/login";
  }
}

export async function fetchMe(opts: { fresh?: boolean } = {}): Promise<UserMe | null> {
  const token = getToken();
  if (!token) return null;
  if (!opts.fresh && meCache && meCache.token === token) return meCache.promise;
  const promise = api<UserMe>("/auth/me").catch(() => {
    meCache = null;
    return null;
  });
  meCache = { token, promise };
  return promise;
}

/** Cached current user; `loading` is true only while the first request is in flight. */
export function useMe() {
  const [me, setMe] = useState<UserMe | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    if (!getToken()) {
      setLoading(false);
      return;
    }
    fetchMe().then((u) => {
      if (!alive) return;
      setMe(u);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);
  return { me, loading };
}
