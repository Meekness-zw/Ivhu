"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ProductCard } from "@/components/product-card";
import { Search } from "@/components/icons";
import { LiquidTabs } from "@/components/liquid-tabs";
import type { Brand, Category, Product } from "@/lib/types";

const sorts = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
} as const;

type SortKey = keyof typeof sorts;

/** /shop?brand=ivhu&type=serums. `category` is still read for older links. */
function shopHref(brand?: string, type?: string) {
  const q = new URLSearchParams();
  if (brand) q.set("brand", brand);
  if (type) q.set("type", type);
  const s = q.toString();
  return s ? `/shop?${s}` : "/shop";
}

type Props = { products: Product[]; categories: Category[]; brands: Brand[] };

export function ShopCatalog({ products, categories, brands }: Props) {
  const params = useSearchParams();
  const brand = brands.find((b) => b.slug === params.get("brand"));
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("featured");

  // Brands with products, so shoppers never land on an empty brand.
  const brandCounts = new Map(brands.map((b) => [b.slug, products.filter((p) => p.brand === b.slug).length]));
  const shownBrands = brands.filter((b) => brandCounts.get(b.slug));

  // Product types are narrowed to the chosen brand.
  const inBrand = brand ? products.filter((p) => p.brand === brand.slug) : products;
  const types = categories
    .map((c) => ({ ...c, count: inBrand.filter((p) => p.category === c.slug).length }))
    .filter((c) => c.count > 0);
  const type = types.find((c) => c.slug === (params.get("type") ?? params.get("category")));

  const q = query.trim().toLowerCase();
  const filtered = inBrand.filter(
    (p) =>
      (!type || p.category === type.slug) &&
      (!q || [p.name, p.subtitle, p.brandName ?? "", ...p.keyIngredients].some((s) => s.toLowerCase().includes(q))),
  );
  const list =
    sort === "price-asc"
      ? [...filtered].sort((a, b) => a.price - b.price)
      : sort === "price-desc"
        ? [...filtered].sort((a, b) => b.price - a.price)
        : filtered;

  const brandPill = (active: boolean) =>
    `shrink-0 whitespace-nowrap rounded-full px-5 py-2.5 text-[15px] transition-colors duration-300 ${
      active ? "text-white delay-150" : "text-ink-soft hover:text-moss"
    }`;

  const pill = (active: boolean) =>
    `shrink-0 rounded-full px-4 py-2 text-sm transition-colors duration-300 ${
      active ? "text-white delay-150" : "text-ink-soft hover:text-ink"
    }`;

  return (
    <>
      {shownBrands.length > 0 && (
        <section aria-labelledby="brands-heading" className="mt-3 rounded-[36px] bg-white px-4 pt-5 pb-4 sm:px-6">
          <div className="flex items-baseline justify-between px-2 pb-3">
            <h2 id="brands-heading" className="scroll-mt-28 text-2xl">
              Shop by <span className="text-moss italic">brand</span>
            </h2>
            <p className="text-sm text-stone">{shownBrands.length} {shownBrands.length === 1 ? "brand" : "brands"}</p>
          </div>
          <div className="no-scrollbar -mx-1 overflow-x-auto px-1 [mask-image:linear-gradient(to_right,black_90%,transparent)]">
            <LiquidTabs activeKey={brand?.slug ?? "all"} className="gap-1 py-1 pr-16">
              <Link href={shopHref()} scroll={false} data-liquid-key="all" className={brandPill(!brand)}>
                All brands <sup className="ml-0.5 text-[10px] opacity-60">{products.length}</sup>
              </Link>
              {shownBrands.map((b) => (
                <Link
                  key={b.slug}
                  href={shopHref(b.slug)}
                  scroll={false}
                  data-liquid-key={b.slug}
                  aria-current={brand?.slug === b.slug ? "page" : undefined}
                  className={brandPill(brand?.slug === b.slug)}
                >
                  {b.name} <sup className="ml-0.5 text-[10px] opacity-60">{brandCounts.get(b.slug)}</sup>
                </Link>
              ))}
            </LiquidTabs>
          </div>
        </section>
      )}

      {brand && (
        <div key={brand.slug} className="animate-fade-up mt-3 flex flex-col gap-1 rounded-[28px] bg-mist px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-lg tracking-tight text-moss">
            <span className="font-serif text-2xl italic">{brand.name}</span>
            {brand.blurb && <span className="text-ink-soft">: {brand.blurb}</span>}
          </p>
          <Link href={shopHref()} scroll={false} className="text-sm text-moss underline-offset-4 hover:underline">
            See all brands
          </Link>
        </div>
      )}

      <div className="sticky top-[84px] z-30 mt-3 flex flex-col gap-3 rounded-[28px] bg-paper/85 py-2 backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between">
        <nav className="no-scrollbar overflow-x-auto" aria-label="Product type">
          <LiquidTabs activeKey={type?.slug ?? "all"} className="gap-0.5 p-1">
            <Link href={shopHref(brand?.slug)} scroll={false} data-liquid-key="all" className={pill(!type)}>
              All types <sup className="text-[9px] opacity-60">{inBrand.length}</sup>
            </Link>
            {types.map((c) => (
              <Link
                key={c.slug}
                href={shopHref(brand?.slug, c.slug)}
                scroll={false}
                data-liquid-key={c.slug}
                aria-current={type?.slug === c.slug ? "page" : undefined}
                className={pill(type?.slug === c.slug)}
              >
                {c.name} <sup className="text-[9px] opacity-60">{c.count}</sup>
              </Link>
            ))}
          </LiquidTabs>
        </nav>
        <div className="flex gap-2">
          <label className="flex h-10 flex-1 items-center gap-2 rounded-full bg-white px-4 ring-1 ring-black/5 focus-within:ring-sage lg:w-64 lg:flex-none">
            <Search width={16} height={16} className="text-stone" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find your ritual"
              aria-label="Search products"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-stone"
            />
          </label>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="Sort products"
            className="h-10 rounded-full bg-white px-4 text-sm ring-1 ring-black/5 outline-none"
          >
            {Object.entries(sorts).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      {type && (
        <p className="mt-6 px-2 text-ink-soft">
          <span className="text-ink">{type.name}</span>
          {brand && <> by {brand.name}</>}
          {type.blurb && <>: {type.blurb.toLowerCase()}</>}
        </p>
      )}

      {list.length > 0 ? (
        <div key={`${brand?.slug ?? "all"}-${type?.slug ?? "all"}-${sort}`} className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {list.map((p, i) => (
            <ProductCard key={p.slug} product={p} index={i} columns={4} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-[36px] bg-white py-24 text-center">
          <p className="font-serif text-4xl">Nothing found</p>
          <p className="mt-2 text-stone">Try another search, brand or product type.</p>
        </div>
      )}
    </>
  );
}
