"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ProductCard } from "@/components/product-card";
import { Search } from "@/components/icons";
import type { Category, Product } from "@/lib/types";

const sorts = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
} as const;

type SortKey = keyof typeof sorts;

export function ShopCatalog({ products, categories }: { products: Product[]; categories: Category[] }) {
  const params = useSearchParams();
  const category = categories.find((c) => c.slug === params.get("category"));
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("featured");

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = products.filter(
      (p) =>
        (!category || p.category === category.slug) &&
        (!q ||
          [p.name, p.subtitle, ...p.keyIngredients].some((s) => s.toLowerCase().includes(q))),
    );
    if (sort === "price-asc") return [...filtered].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") return [...filtered].sort((a, b) => b.price - a.price);
    return filtered;
  }, [products, category, query, sort]);

  const pill = (active: boolean) =>
    `shrink-0 rounded-full px-4 py-2 text-sm transition ${
      active ? "bg-ink text-white" : "bg-white text-ink-soft ring-1 ring-black/5 hover:text-ink"
    }`;

  return (
    <>
      <div className="sticky top-[84px] z-30 mt-3 flex flex-col gap-3 rounded-[28px] bg-cream/85 py-2 backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          <Link href="/shop" scroll={false} className={pill(!category)}>
            All <sup className="text-[9px] opacity-60">{products.length}</sup>
          </Link>
          {categories.map((c) => (
            <Link key={c.slug} href={`/shop?category=${c.slug}`} scroll={false} className={pill(category?.slug === c.slug)}>
              {c.name}{" "}
              <sup className="text-[9px] opacity-60">{products.filter((p) => p.category === c.slug).length}</sup>
            </Link>
          ))}
        </div>
        <div className="flex gap-2">
          <label className="flex h-10 flex-1 items-center gap-2 rounded-full bg-white px-4 ring-1 ring-black/5 lg:w-64 lg:flex-none">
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

      {category && (
        <p className="mt-6 px-2 text-ink-soft">
          <span className="text-ink">{category.name}</span> — {category.blurb.toLowerCase()}
        </p>
      )}

      {list.length > 0 ? (
        <div key={`${category?.slug ?? "all"}-${sort}`} className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {list.map((p, i) => (
            <ProductCard key={p.slug} product={p} index={i} columns={4} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-[36px] bg-white py-24 text-center">
          <p className="font-serif text-4xl">Nothing found</p>
          <p className="mt-2 text-stone">Try another search or category.</p>
        </div>
      )}
    </>
  );
}
