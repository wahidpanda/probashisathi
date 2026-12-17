import { useId } from "react";

const PLANE =
  "M12 1.5C13 1.5 13.6 2.5 13.6 3.9V9L21.6 13.6V15.8L13.6 13.4V18.4L16.2 20.4V22.2L12 21.2 7.8 22.2V20.4L10.4 18.4V13.4L2.4 15.8V13.6L10.4 9V3.9C10.4 2.5 11 1.5 12 1.5Z";

/** Shield + guiding path mark: protection on the journey abroad. */
export function BrandLogo({ size = 40, className = "" }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <defs>
        <linearGradient id={`bg-${id}`} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7dd3fc" />
          <stop offset="0.5" stopColor="#0ea5e9" />
          <stop offset="1" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#bg-${id})`} />
      <path d="M8 50c0-3.3 2.7-6 6-6 1-3 3.8-5 7-5 3.6 0 6.6 2.6 7.2 6H28c2.4 0 4 1.6 4 3.6V50H8Z" fill="white" fillOpacity="0.35" />
      <path
        d="M32 12 47 18v12c0 10.5-6.4 18.4-15 22-8.6-3.6-15-11.5-15-22V18l15-6Z"
        fill="white"
        fillOpacity="0.97"
      />
      <path
        d="M24.5 36.5c3-1.2 4.4-4 7.5-6.4 3-2.4 5.5-2.8 7.6-2.4"
        stroke="#0284c7"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeDasharray="0.1 5"
      />
      <path d={PLANE} transform="translate(43.5 19.5) rotate(45) scale(0.52) translate(-12 -12)" fill="#f59e0b" />
      <circle cx="24" cy="37" r="2.6" fill="#0284c7" />
    </svg>
  );
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <BrandLogo size={compact ? 32 : 38} />
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white">প্রবাসী সাথী</span>
        <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-sky-600 dark:text-sky-400">
          ProbashiSathi
        </span>
      </span>
    </span>
  );
}
