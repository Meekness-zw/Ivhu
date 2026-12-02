import Link from "next/link";
import type { Category } from "@/lib/types";
import { LogoMark } from "./logo";

export function Footer({ categories }: { categories: Category[] }) {
  return (
    <footer className="px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="mx-auto max-w-[1400px] overflow-hidden rounded-[36px] bg-ink px-6 pt-14 pb-6 text-cream sm:px-12">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <LogoMark className="size-12 bg-cream text-ink" />
            <p className="mt-6 max-w-xs text-sm leading-relaxed text-cream/60">
              <span className="text-cream">ivhu</span> means <em className="font-serif text-base">earth</em>. We make honest,
              botanical skincare rooted in African plants — gentle on skin, kind to the ground it grows from.
            </p>
          </div>

          <FooterCol title="Shop">
            {categories.map((c) => (
              <FooterLink key={c.slug} href={`/shop?category=${c.slug}`}>
                {c.name}
              </FooterLink>
            ))}
          </FooterCol>

          <FooterCol title="ivhu">
            <FooterLink href="/#story">Our story</FooterLink>
            <FooterLink href="/#ingredients">Ingredients</FooterLink>
            <FooterLink href="/#best-sellers">Best sellers</FooterLink>
          </FooterCol>

          <FooterCol title="Help">
            <FooterLink href="#">Delivery & returns</FooterLink>
            <FooterLink href="#">Contact us</FooterLink>
            <FooterLink href="#">Instagram</FooterLink>
          </FooterCol>
        </div>

        <p
          aria-hidden
          className="mt-16 -mb-6 text-center font-serif text-[30vw] leading-[0.75] tracking-tight text-cream/[0.07] select-none md:text-[22vw] xl:text-[300px]"
        >
          ivhu
        </p>

        <div className="relative flex flex-col justify-between gap-2 border-t border-cream/10 pt-5 text-xs text-cream/40 sm:flex-row">
          <span>© 2026 ivhu skincare. All rights reserved.</span>
          <span>Made with care, from the earth.</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs tracking-[0.18em] text-cream/40 uppercase">{title}</p>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="text-sm text-cream/80 transition hover:text-cream">
        {children}
      </Link>
    </li>
  );
}
