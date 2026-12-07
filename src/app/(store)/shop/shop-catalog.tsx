"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ProductCard } from "@/components/product-card";
import { Search } from "@/components/icons";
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

  const pill = (active: boolean) =>
    `shrink-0 rounded-full px-4 py-2 text-sm transition ${
      active ? "bg-moss text-white" : "bg-white text-ink-soft ring-1 ring-black/5 hover:text-ink hover:ring-sage/60"
    }`;

  return (
    <>
      {shownBrands.length > 0 && (
        <section aria-labelledby="brands-heading" className="mt-3 rounded-[36px] bg-white p-3 sm:p-4">
          <div className="flex items-baseline justify-between px-3 pt-2 pb-4">
            <h2 id="brands-heading" className="scroll-mt-28 text-xl tracking-tight">
              Shop by <span className="font-serif text-2xl italic">brand</span>
            </h2>
            <p className="text-sm text-stone">{shownBrands.length} {shownBrands.length === 1 ? "brand" : "brands"}</p>
          </div>
          <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto">
            <BrandTile href={shopHref()} active={!brand} name="All brands" count={products.length} />
            {shownBrands.map((b) => (
              <BrandTile
                key={b.slug}
                href={shopHref(b.slug)}
                active={brand?.slug === b.slug}
                name={b.name}
                image={b.image}
                count={brandCounts.get(b.slug) ?? 0}
              />
            ))}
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
        <div className="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Product type">
          <Link href={shopHref(brand?.slug)} scroll={false} className={pill(!type)}>
            All types <sup className="text-[9px] opacity-60">{inBrand.length}</sup>
          </Link>
          {types.map((c) => (
            <Link key={c.slug} href={shopHref(brand?.slug, c.slug)} scroll={false} className={pill(type?.slug === c.slug)}>
              {c.name} <sup className="text-[9px] opacity-60">{c.count}</sup>
            </Link>
          ))}
        </div>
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

function BrandTile({ href, active, name, image, count }: { href: string; active: boolean; name: string; image?: string | null; count: number }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={`group flex w-[190px] shrink-0 snap-start items-center gap-3 rounded-[24px] p-2 pr-4 transition duration-300 ${
        active ? "bg-mist ring-2 ring-moss" : "bg-cream/60 ring-1 ring-black/[0.04] hover:bg-mist"
      }`}
    >
      {image ? (
        <span className="relative size-14 shrink-0 overflow-hidden rounded-[18px] bg-white">
          <Image src={image} alt="" fill sizes="56px" className="object-cover transition duration-500 group-hover:scale-105" />
        </span>
      ) : (
        <span
          className={`grid size-14 shrink-0 place-items-center rounded-[18px] font-serif text-2xl italic transition ${
            active ? "bg-moss text-white" : "bg-white text-moss group-hover:bg-sage group-hover:text-white"
          }`}
        >
          {name === "All brands" ? "✦" : name.charAt(0).toLowerCase()}
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate tracking-tight">{name}</span>
        <span className="text-xs text-stone">
          {count} product{count === 1 ? "" : "s"}
        </span>
      </span>
    </Link>
  );
}
