"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "./cart-provider";
import { Logo } from "./logo";
import { Bag, Close, Menu, Search } from "./icons";
import type { Brand, Category } from "@/lib/types";

const nav = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop#brands-heading", label: "Brands" },
  { href: "/#best-sellers", label: "Best sellers" },
  { href: "/#story", label: "Our story" },
];

export function Header({ categories, brands }: { categories: Category[]; brands: Brand[] }) {
  const { count, openCart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
      <div
        className={`relative mx-auto flex max-w-[1400px] items-center justify-between rounded-full p-2 ring-1 backdrop-blur-xl transition-all duration-500 ease-out ${
          scrolled
            ? "bg-white/75 shadow-[0_12px_40px_-20px_rgba(59,33,22,0.25)] ring-black/5"
            : "bg-white/90 ring-black/[0.03]"
        }`}
      >
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="flex size-11 items-center justify-center gap-2 rounded-full ring-1 ring-black/10 transition hover:bg-cream sm:w-auto sm:px-4"
            aria-expanded={menuOpen}
            aria-label="Menu"
          >
            {menuOpen ? <Close width={18} height={18} /> : <Menu width={18} height={18} />}
            <span className="hidden text-sm sm:inline">Menu</span>
          </button>
          <nav className="hidden items-center lg:flex">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-full px-4 py-2 text-sm text-ink-soft transition hover:text-ink">
                {n.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="absolute left-1/2 -translate-x-1/2">
          <Logo />
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/shop"
            className="hidden size-11 place-items-center rounded-full ring-1 ring-black/10 transition hover:bg-cream sm:grid"
            aria-label="Search products"
          >
            <Search width={18} height={18} />
          </Link>
          <button
            onClick={openCart}
            className="flex size-11 items-center justify-center gap-3 rounded-full ring-1 ring-black/10 transition hover:bg-cream sm:w-auto sm:py-1 sm:pr-1 sm:pl-4"
            aria-label={`Open bag, ${count} items`}
          >
            <span className="hidden text-sm sm:inline">Cart</span>
            <span className="relative grid size-9 place-items-center rounded-full bg-ink text-white">
              <Bag width={17} height={17} />
              {count > 0 && (
                <span
                  key={count}
                  className="animate-pop absolute -top-1 -right-1 grid size-[18px] place-items-center rounded-full bg-moss text-[10px] font-medium text-white ring-2 ring-white"
                >
                  {count}
                </span>
              )}
            </span>
          </button>
        </div>
      </div>

      {/* Menu sheet: a light, compact dropdown */}
      <div
        className={`mx-auto mt-2 max-w-[1400px] overflow-hidden rounded-[28px] bg-white ring-1 ring-black/5 transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${
          menuOpen ? "max-h-[85vh] overflow-y-auto opacity-100" : "pointer-events-none max-h-0 opacity-0"
        }`}
      >
        <div className="grid gap-8 px-6 py-8 sm:grid-cols-2 sm:px-10 lg:grid-cols-[1fr_2fr_1fr] lg:gap-12">
          <MenuColumn title="Menu">
            {nav.map((n) => (
              <MenuLink key={n.href} href={n.href} onClick={() => setMenuOpen(false)} large>
                {n.label}
              </MenuLink>
            ))}
          </MenuColumn>

          {brands.length > 0 && (
            <MenuColumn title="Brands" className="sm:order-last sm:col-span-2 lg:order-none lg:col-span-1">
              <div className="columns-2 gap-8 sm:columns-3">
                {[...brands]
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((b) => (
                    <MenuLink key={b.slug} href={`/shop?brand=${b.slug}`} onClick={() => setMenuOpen(false)}>
                      {b.name}
                    </MenuLink>
                  ))}
              </div>
            </MenuColumn>
          )}

          <MenuColumn title="Product types">
            {categories.map((c) => (
              <MenuLink key={c.slug} href={`/shop?type=${c.slug}`} onClick={() => setMenuOpen(false)}>
                {c.name}
              </MenuLink>
            ))}
          </MenuColumn>
        </div>
      </div>
    </header>
  );
}

function MenuColumn({ title, className = "", children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <p className="mb-3 text-[11px] tracking-[0.2em] text-stone uppercase">{title}</p>
      {children}
    </div>
  );
}

function MenuLink({ href, onClick, large, children }: { href: string; onClick: () => void; large?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`block w-fit py-1 transition-colors duration-200 hover:text-moss ${large ? "text-lg text-ink" : "text-[15px] text-ink-soft"}`}
    >
      {children}
    </Link>
  );
}
