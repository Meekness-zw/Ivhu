import Link from "next/link";

export function LogoMark({ className = "size-10" }: { className?: string }) {
  return (
    <span className={`grid place-items-center rounded-full bg-ink text-cream ${className}`}>
      <svg viewBox="0 0 24 24" className="size-1/2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
        {/* a sprouting seed: roots below, leaves above */}
        <path d="M12 21V9" />
        <path d="M12 12c-4 0-6-3-6-6 3.5 0 6 2 6 6Z" />
        <path d="M12 10c0-4 2.5-6 6-6 0 3.5-2 6-6 6Z" />
        <path d="M12 18c-1.5 0-3 1-3.5 2.5M12 18c1.5 0 3 1 3.5 2.5" />
      </svg>
    </span>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="ivhu home">
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="font-serif text-[28px] leading-[0.8] tracking-tight">ivhu</span>
        <span className="mt-1 hidden text-[9px] sm:block tracking-[0.22em] text-stone uppercase">skin from the earth</span>
      </span>
    </Link>
  );
}
