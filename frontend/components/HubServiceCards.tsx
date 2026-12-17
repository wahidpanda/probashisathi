"use client";

import Link from "next/link";
import { motion } from "framer-motion";

export type HubLink = {
  href: string;
  label: string;
  desc: string;
  grad: string;
  danger?: boolean;
  icon?: string;
};

export function HubServiceCards({ links }: { links: HubLink[] }) {
  return (
    <div className="-mx-1 overflow-x-auto pb-2">
      <div className="flex min-w-min gap-3 px-1">
        {links.map((l, i) => (
          <motion.div
            key={l.href}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.04 }}
          >
            <Link
              href={l.href}
              className={`flex h-[108px] w-[132px] shrink-0 flex-col justify-between rounded-2xl border bg-white p-3 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg dark:border-white/10 dark:bg-slate-900/90 ${
                l.danger ? "border-red-200 dark:border-red-900/50" : "border-emerald-100/80"
              }`}
            >
              <div
                className={`h-9 w-9 rounded-xl bg-gradient-to-br ${l.grad} shadow-inner`}
                aria-hidden
              />
              <div>
                <p className="line-clamp-2 text-xs font-bold leading-tight text-emerald-950 dark:text-emerald-100">
                  {l.label}
                </p>
                <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">{l.desc}</p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}