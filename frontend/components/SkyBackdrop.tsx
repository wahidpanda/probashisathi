"use client";

import { motion } from "framer-motion";
import { Plane } from "lucide-react";

const CLOUDS = [
  { top: "8%", w: 140, h: 44, dur: 95, delay: -10, opacity: 0.95 },
  { top: "22%", w: 90, h: 30, dur: 70, delay: -40, opacity: 0.8 },
  { top: "38%", w: 180, h: 54, dur: 120, delay: -75, opacity: 0.7 },
  { top: "60%", w: 110, h: 36, dur: 85, delay: -20, opacity: 0.6 },
  { top: "78%", w: 150, h: 46, dur: 110, delay: -55, opacity: 0.5 },
];

/** Drifting clouds, stars at night and an occasional plane — sits behind page content. */
export function SkyBackdrop({ plane = false, fixed = false, dense = true }: { plane?: boolean; fixed?: boolean; dense?: boolean }) {
  const clouds = dense ? CLOUDS : CLOUDS.filter((_, i) => i % 2 === 0);
  return (
    <div aria-hidden className={`pointer-events-none inset-0 overflow-hidden ${fixed ? "fixed -z-10" : "absolute"}`}>
      <div className="stars absolute inset-0" />
      {clouds.map((c, i) => (
        <span
          key={i}
          className="cloud"
          style={{
            top: c.top,
            left: 0,
            width: c.w,
            height: c.h,
            opacity: c.opacity,
            animationDuration: `${c.dur}s`,
            animationDelay: `${c.delay}s`,
          }}
        />
      ))}
      {plane && (
        <motion.div
          className="absolute left-0 top-[14%] flex items-center"
          initial={{ x: "-15vw", y: 40 }}
          animate={{ x: "115vw", y: [40, 0, -30] }}
          transition={{ duration: 22, repeat: Infinity, ease: "linear", repeatDelay: 4 }}
        >
          <span className="h-[2px] w-40 rounded-full bg-gradient-to-r from-transparent via-white/80 to-white dark:via-white/30 dark:to-white/40" />
          <Plane className="h-7 w-7 rotate-45 fill-white text-sky-600 drop-shadow-md dark:fill-slate-200 dark:text-slate-400" />
        </motion.div>
      )}
    </div>
  );
}
