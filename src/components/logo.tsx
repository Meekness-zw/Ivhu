import Image from "next/image";
import Link from "next/link";

/** The round ivhu badge (public/logo.svg). Size it with a `size-*` class. */
export function LogoMark({ className = "size-10", priority = false }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/logo.svg"
      alt="ivhu"
      width={850}
      height={852}
      unoptimized
      priority={priority}
      className={`shrink-0 rounded-full ${className}`}
    />
  );
}

export function Logo() {
  return (
    <Link href="/" className="block rounded-full transition duration-500 ease-out hover:-rotate-6" title="ivhu home">
      <LogoMark className="size-12 sm:size-[52px]" priority />
    </Link>
  );
}
