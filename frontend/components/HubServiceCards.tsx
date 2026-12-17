"use client";

import Link from "next/link";
import { motion } from "framer-motion";

export type HubLink = {
  href: string;
  label: string;
  desc: string;
  grad: string;
  danger?: boolean;
  icon?: React.ReactNode;
};

/** Fixed grid — no horizontal scroll; fits one viewport on hub. */
export function HubServiceCards({ links }: { links: HubLink[] }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {links.map((l, i) => (
        <motion.div
          key={l.href}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.03 }}
        >
          <Link
            href={l.href}
            className={`flex min-h-[92px] flex-col justify-between rounded-xl border bg-white p-2.5 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg dark:border-white/10 dark:bg-slate-900/90 ${
              l.danger ? "border-red-200/80" : "border-emerald-100/90"
            }`}
          >
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br text-lg text-white ${l.grad}`}
              aria-hidden
            >
              {l.icon ?? "•"}
            </div>
            <div>
              <p className="line-clamp-2 text-[11px] font-bold leading-tight text-emerald-950 dark:text-emerald-100">
                {l.label}
              </p>
              <p className="line-clamp-1 text-[9px] text-slate-500">{l.desc}</p>
            </div>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}