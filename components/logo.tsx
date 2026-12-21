import Link from "next/link";

export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#123B70" />
      <path d="M14 22.5 32 14l18 8.5L32 31z" fill="#2688D8" />
      <path d="M20 28v11c0 3.5 5.4 7 12 7s12-3.5 12-7V28l-12 5.7z" fill="#fff" />
      <circle cx="50" cy="26" r="3.5" fill="#F59E0B" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label="ShuleKit Kenya home" className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="font-display text-[1.05rem] leading-none font-extrabold tracking-tight text-navy dark:text-foreground sm:text-xl">
        ShuleKit<span className="text-bright"> Kenya</span>
      </span>
    </Link>
  );
}
