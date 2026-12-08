import Link from "next/link";
import type { Brand, Category } from "@/lib/types";
import { LogoMark } from "./logo";

/** Long lists wrap as compact pills and stop at this many, with a "view all" link. */
const MAX_BRANDS = 12;
const MAX_TYPES = 8;

export function Footer({ categories, brands }: { categories: Category[]; brands: Brand[] }) {
  return (
    <footer className="px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="mx-auto max-w-[1400px] rounded-[36px] bg-ink px-6 pt-12 pb-6 text-cream sm:px-10 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr_auto] lg:gap-14">
          {/* Brand story */}
          <div className="flex gap-5 lg:flex-col">
            <LogoMark className="size-16 sm:size-20" />
            <p className="max-w-xs text-sm leading-relaxed text-cream/60">
              <span className="text-cream">ivhu</span> means <em className="font-serif text-base">earth</em>. Honest,
              gentle skincare, chosen with care.
            </p>
          </div>

          {/* Shop: brands first, then product types */}
          <div className="space-y-7">
            {brands.length > 0 && (
              <PillGroup title="Brands" viewAll={brands.length > MAX_BRANDS ? "/shop#brands-heading" : undefined}>
                {brands.slice(0, MAX_BRANDS).map((b) => (
                  <Pill key={b.slug} href={`/shop?brand=${b.slug}`}>
                    {b.name}
                  </Pill>
                ))}
              </PillGroup>
            )}
            <PillGroup title="Shop by type" viewAll={categories.length > MAX_TYPES ? "/shop" : undefined}>
              {categories.slice(0, MAX_TYPES).map((c) => (
                <Pill key={c.slug} href={`/shop?type=${c.slug}`}>
                  {c.name}
                </Pill>
              ))}
            </PillGroup>
          </div>

          {/* Small link lists side by side */}
          <div className="grid grid-cols-2 gap-8 sm:max-w-sm lg:gap-12">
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
        </div>

        <div className="mt-12 flex flex-col justify-between gap-2 border-t border-cream/10 pt-5 text-xs text-cream/40 sm:flex-row sm:items-end">
          <span>© 2026 ivhu skincare. All rights reserved.</span>
          <span>Made with care, from the earth.</span>
        </div>
      </div>
    </footer>
  );
}

function PillGroup({ title, viewAll, children }: { title: string; viewAll?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-xs tracking-[0.18em] text-sage uppercase">{title}</p>
        {viewAll && (
          <Link href={viewAll} className="text-xs text-cream/50 transition hover:text-sage">
            View all →
          </Link>
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5">{children}</ul>
    </div>
  );
}

function Pill({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        className="inline-block rounded-full px-3 py-1.5 text-[13px] text-cream/80 ring-1 ring-cream/15 transition hover:bg-sage hover:text-ink hover:ring-sage"
      >
        {children}
      </Link>
    </li>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs tracking-[0.18em] text-sage uppercase">{title}</p>
      <ul className="mt-3 space-y-2">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="text-sm whitespace-nowrap text-cream/80 transition hover:text-sage">
        {children}
      </Link>
    </li>
  );
}
