"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useLocale } from "@/components/LocaleProvider";
import { logout, useClientSession } from "@/lib/auth-session";
import { BrandLogo } from "@/components/BrandLogo";
import { IconAlert, IconChat } from "@/components/icons/AppIcons";

const navKeys = [
  { href: "/hub", key: "hub" as const },
  { href: "/chat", key: "chat" as const },
  { href: "/emergency", key: "emergency" as const },
  { href: "/account", key: "account" as const },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale, t } = useLocale();
  const hasSession = useClientSession();
  const labels: Record<string, string> = {
    hub: locale === "bn" ? "হোম" : "Home",
    chat: t.chat,
    emergency: t.emergency,
    account: locale === "bn" ? "অ্যাকাউন্ট" : "Account",
  };

  const showBack = pathname !== "/hub" && pathname !== "/";

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/80 via-white to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <header className="sticky top-0 z-40 border-b border-emerald-100/80 bg-white/80 backdrop-blur-lg dark:border-white/10 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            {showBack && (
              <button
                type="button"
                onClick={() => router.back()}
                className="shrink-0 rounded-lg border border-slate-200 px-2 py-1 text-sm text-slate-700 dark:border-white/15 dark:text-slate-200"
                aria-label={locale === "bn" ? "পিছনে" : "Back"}
              >
                ←
              </button>
            )}
            <Link href="/hub" className="flex min-w-0 items-center gap-2">
              <BrandLogo size={32} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-base font-bold text-emerald-900 dark:text-emerald-100">{t.appNameBn}</span>
                <span className="text-[9px] uppercase tracking-wider text-emerald-600">{t.appName}</span>
              </span>
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setLocale("bn")}
              className={`text-xs px-2 ${locale === "bn" ? "font-bold text-emerald-700 dark:text-emerald-400" : "text-slate-400"}`}
            >
              BN
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`text-xs px-2 ${locale === "en" ? "font-bold text-emerald-700" : "text-slate-400"}`}
            >
              EN
            </button>
            {hasSession && (
              <button
                type="button"
                onClick={logout}
                className="hidden text-xs font-medium text-red-600 md:inline"
              >
                {locale === "bn" ? "লগআউট" : "Logout"}
              </button>
            )}
            <Link href="/ngo" className="text-xs font-medium text-slate-600 hover:text-emerald-700">
              NGO
            </Link>
          </div>
        </div>
      </header>

      <motion.main
        key={pathname}
        className="mx-auto max-w-3xl px-4 py-6 pb-28 md:pb-8"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        {children}
      </motion.main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-emerald-100 bg-white/95 px-2 py-2 backdrop-blur-lg dark:border-white/10 dark:bg-slate-950/95 md:hidden">
        <ul className="mx-auto flex max-w-lg justify-around">
          {navKeys.map((item) => {
            const href = item.key === "account" && !hasSession ? "/login" : item.href;
            const active =
              pathname === href ||
              (item.key === "account" && (pathname === "/login" || pathname === "/account"));
            return (
              <li key={item.href}>
                <Link
                  href={href}
                  className={`flex flex-col items-center rounded-xl px-3 py-1 text-[10px] ${
                    active ? "text-emerald-700 font-semibold" : "text-slate-500"
                  }`}
                >
                  <span className="text-lg">
                    {item.key === "hub" && <BrandLogo size={22} />}
                    {item.key === "chat" && <IconChat className="h-5 w-5" />}
                    {item.key === "emergency" && <IconAlert className="h-5 w-5 text-red-600" />}
                    {item.key === "account" && "👤"}
                  </span>
                  {labels[item.key]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}