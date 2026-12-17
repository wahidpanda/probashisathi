"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, LogIn, LogOut } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LocaleSwitch } from "@/components/LocaleSwitch";
import { useLocale } from "@/components/LocaleProvider";
import { logout, useClientSession } from "@/lib/auth-session";
import { BrandMark } from "@/components/BrandLogo";
import { MOBILE_NAV, NAV_ITEMS } from "@/lib/nav";
import { SkyBackdrop } from "@/components/SkyBackdrop";
import { InstallAppButton } from "@/components/InstallApp";

const WIDE_ROUTES = ["/ngo", "/complaint"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale } = useLocale();
  const isBn = locale === "bn";
  const hasSession = useClientSession();

  const isActive = (href: string) =>
    pathname === href || (href !== "/hub" && pathname.startsWith(href + "/")) || (href === "/account" && pathname === "/login");
  const resolveHref = (href: string) => (href === "/account" && !hasSession ? "/login" : href);
  const wide = WIDE_ROUTES.some((r) => pathname === r || pathname.startsWith(r + "/"));
  const showBack = pathname !== "/hub";

  return (
    <div className="relative isolate min-h-screen">
      <SkyBackdrop fixed dense={false} />
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/90 lg:flex">
        <Link href="/" className="flex h-16 items-center border-b border-slate-100 px-5 dark:border-white/5">
          <BrandMark compact />
        </Link>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const href = resolveHref(item.href);
            const active = isActive(item.href);
            const danger = item.href === "/emergency";
            return (
              <Link
                key={item.href}
                href={href}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-sky-50 text-sky-800 dark:bg-sky-500/10 dark:text-sky-300"
                    : danger
                      ? "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
                }`}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                    active
                      ? `bg-gradient-to-br text-white shadow-md ${item.grad}`
                      : "bg-slate-100 text-slate-500 group-hover:bg-white dark:bg-white/5 dark:text-slate-400"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                {isBn ? item.bn : item.en}
                {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-sky-500" />}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-100 p-3 dark:border-white/5">
          {hasSession ? (
            <button type="button" onClick={logout} className="btn-outline w-full">
              <LogOut className="h-4 w-4" /> {isBn ? "লগআউট" : "Log out"}
            </button>
          ) : (
            <Link href="/login" className="btn-primary w-full">
              <LogIn className="h-4 w-4" /> {isBn ? "লগইন" : "Log in"}
            </Link>
          )}
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/80">
          <div className="flex h-16 items-center justify-between gap-3 px-4 md:px-6">
            <div className="flex min-w-0 items-center gap-2">
              {showBack && (
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-sky-300 hover:text-sky-700 dark:border-white/10 dark:text-slate-300"
                  aria-label={isBn ? "পিছনে" : "Back"}
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}
              <Link href="/hub" className="lg:hidden">
                <BrandMark compact />
              </Link>
            </div>
            <div className="flex items-center gap-2">
              <InstallAppButton compact />
              <LocaleSwitch />
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main className={`mx-auto px-4 py-6 pb-28 md:px-6 lg:pb-10 ${wide ? "max-w-7xl" : "max-w-5xl"}`}>{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/95 lg:hidden">
        <ul className="mx-auto flex max-w-lg justify-around px-1 py-1.5">
          {MOBILE_NAV.map((path) => {
            const item = NAV_ITEMS.find((n) => n.href === path)!;
            const Icon = item.icon;
            const active = isActive(item.href);
            const danger = path === "/emergency";
            return (
              <li key={path}>
                <Link
                  href={resolveHref(path)}
                  className={`flex min-w-[60px] flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold transition ${
                    active
                      ? "text-sky-700 dark:text-sky-400"
                      : danger
                        ? "text-red-500"
                        : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <span
                    className={`flex h-8 w-12 items-center justify-center rounded-full transition ${
                      active ? "bg-sky-100 dark:bg-sky-500/15" : ""
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  {isBn ? item.bn : item.en}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
