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

export function logout() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("access_token");
    window.location.href = "/login";
  }
}

export async function fetchMe(): Promise<UserMe | null> {
  if (!getToken()) return null;
  try {
    return await api<UserMe>("/auth/me");
  } catch {
    return null;
  }
}