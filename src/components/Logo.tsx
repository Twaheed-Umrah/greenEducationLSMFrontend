import Link from "next/link";

export function Logo({
  href = "/",
  light = false,
  className = "",
}: {
  href?: string;
  light?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={`inline-flex items-center gap-2 ${className}`}>
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-none bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 13c4-7 12-7 16 0" />
          <path d="M7 16c2.5-4 7.5-4 10 0" />
          <path d="M12 7v3" />
        </svg>
      </span>
      <span className="leading-tight">
        <span className={`block font-heading text-base font-bold tracking-tight ${light ? "text-white" : "text-slate-900"}`}>
          <span className="text-emerald-600">Green</span>
          <span className={light ? " text-white" : ""}> Education</span>
        </span>
        <span className={`block text-[10px] uppercase tracking-[0.18em] ${light ? "text-emerald-100" : "text-slate-500"}`}>
          Learn • Build • Grow
        </span>
      </span>
    </Link>
  );
}
