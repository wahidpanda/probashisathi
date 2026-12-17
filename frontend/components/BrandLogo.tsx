import { useId } from "react";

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
          <stop stopColor="#34d399" />
          <stop offset="0.55" stopColor="#059669" />
          <stop offset="1" stopColor="#0f766e" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#bg-${id})`} />
      <path
        d="M32 12 47 18v12c0 10.5-6.4 18.4-15 22-8.6-3.6-15-11.5-15-22V18l15-6Z"
        fill="white"
        fillOpacity="0.96"
      />
      <path
        d="M24.5 36.5c3-1.2 4.4-4 7.5-6.4 3-2.4 5.5-2.8 7.6-2.4"
        stroke="#059669"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="40.5" cy="27.6" r="3" fill="#f59e0b" />
      <circle cx="24" cy="37" r="2.4" fill="#059669" />
    </svg>
  );
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <BrandLogo size={compact ? 32 : 38} />
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white">প্রবাসী সাথী</span>
        <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
          ProbashiSathi
        </span>
      </span>
    </span>
  );
}
