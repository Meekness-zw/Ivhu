"use client";

import Link from "next/link";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteProduct, updateProductQuick } from "@/app/admin/actions";
import { ProductVisual } from "@/components/product-visual";
import { formatPrice } from "@/lib/format";
import type { Brand, Category, Product } from "@/lib/types";
import { inputClass, Toggle } from "./ui";

type Patch = Partial<Pick<Product, "price" | "published" | "inStock" | "bestSeller" | "isNew" | "brand">>;

export function ProductsTable({ products, categories, brands }: { products: Product[]; categories: Category[]; brands: Brand[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [, startTransition] = useTransition();

  const [optimistic, applyOptimistic] = useOptimistic(products, (list, change: { id: string; patch: Patch } | { remove: string }) =>
    "remove" in change ? list.filter((p) => p.id !== change.remove) : list.map((p) => (p.id === change.id ? { ...p, ...change.patch } : p)),
  );

  const categoryName = useMemo(() => new Map(categories.map((c) => [c.slug, c.name])), [categories]);

  const visible = optimistic.filter(
    (p) =>
      (!category || p.category === category) &&
      (!brand || p.brand === brand) &&
      (!query || `${p.name} ${p.subtitle}`.toLowerCase().includes(query.toLowerCase())),
  );

  function update(product: Product, patch: Patch) {
    startTransition(async () => {
      applyOptimistic({ id: product.id, patch });
      const res = await updateProductQuick(product.id, patch);
      setMessage(res?.ok ? { ok: true, text: `${product.name} updated` } : { ok: false, text: res?.message ?? "Couldn't save" });
      router.refresh();
    });
  }

  function remove(product: Product) {
    if (!confirm(`Delete “${product.name}”? This can't be undone.`)) return;
    startTransition(async () => {
      applyOptimistic({ remove: product.id });
      const res = await deleteProduct(product.id);
      setMessage(res?.ok ? { ok: true, text: `${product.name} deleted` } : { ok: false, text: res?.message ?? "Couldn't delete" });
      router.refresh();
    });
  }

  return (
    <section className="rounded-[28px] bg-white p-3 ring-1 ring-black/[0.04] sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products"
          aria-label="Search products"
          className={`${inputClass} sm:max-w-xs`}
        />
        {brands.length > 0 && (
          <select value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="Filter by brand" className={`${inputClass} sm:max-w-[200px]`}>
            <option value="">All brands</option>
            {brands.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        )}
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by product type" className={`${inputClass} sm:max-w-[200px]`}>
          <option value="">All product types</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        {message && (
          <p
            role="status"
            key={message.text}
            className={`animate-fade-in self-center text-sm sm:ml-auto ${message.ok ? "text-ink-soft" : "text-[#8a3b22]"}`}
          >
            {message.text}
          </p>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="py-16 text-center text-stone">No products found.</p>
      ) : (
        <div className="-mx-3 mt-4 overflow-x-auto sm:mx-0">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="text-xs text-stone">
              <tr className="border-b border-black/5">
                <th className="py-3 pl-3 font-normal">Product</th>
                {brands.length > 0 && <th className="py-3 font-normal">Brand</th>}
                <th className="py-3 font-normal">Price</th>
                <th className="py-3 font-normal">Live</th>
                <th className="py-3 font-normal">In stock</th>
                <th className="py-3 font-normal">Best seller</th>
                <th className="py-3 font-normal">New</th>
                <th className="py-3 pr-3 font-normal" />
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {visible.map((p) => (
                <tr key={p.id} className={`transition ${p.published ? "" : "opacity-60"}`}>
                  <td className="py-3 pl-3">
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 hover:underline">
                      <ProductVisual product={p} className="size-14 shrink-0 rounded-xl" sizes="56px" />
                      <span>
                        <span className="block">{p.name}</span>
                        <span className="text-xs text-stone">
                          {[categoryName.get(p.category) ?? "No type", p.size].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </Link>
                  </td>
                  {brands.length > 0 && (
                    <td className="py-3 pr-3">
                      <select
                        value={p.brand}
                        onChange={(e) => update(p, { brand: e.target.value })}
                        aria-label={`Brand of ${p.name}`}
                        className={`w-36 rounded-xl px-2.5 py-2 ring-1 outline-none focus:ring-2 focus:ring-sage/50 ${
                          p.brand ? "bg-mist/70 text-moss ring-black/5" : "bg-[#f6dcd3]/60 text-[#8a3b22] ring-[#8a3b22]/20"
                        }`}
                      >
                        <option value="">No brand</option>
                        {brands.map((b) => (
                          <option key={b.slug} value={b.slug}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </td>
                  )}
                  <td className="py-3">
                    <PriceInput product={p} onSave={(price) => update(p, { price })} />
                  </td>
                  <td className="py-3">
                    <Toggle label={`Show ${p.name} in store`} hideLabel checked={p.published} onChange={(v) => update(p, { published: v })} />
                  </td>
                  <td className="py-3">
                    <Toggle label={`${p.name} in stock`} hideLabel checked={p.inStock} onChange={(v) => update(p, { inStock: v })} />
                  </td>
                  <td className="py-3">
                    <Toggle label={`${p.name} best seller`} hideLabel checked={!!p.bestSeller} onChange={(v) => update(p, { bestSeller: v })} />
                  </td>
                  <td className="py-3">
                    <Toggle label={`${p.name} new`} hideLabel checked={!!p.isNew} onChange={(v) => update(p, { isNew: v })} />
                  </td>
                  <td className="py-3 pr-3 text-right whitespace-nowrap">
                    <Link href={`/admin/products/${p.id}`} className="rounded-full px-3 py-2 ring-1 ring-black/10 hover:bg-cream">
                      Edit
                    </Link>
                    <button onClick={() => remove(p)} className="ml-1 rounded-full px-3 py-2 text-[#8a3b22] hover:bg-[#f6dcd3]">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** Edit a price in place; saves on Enter or when leaving the field. */
function PriceInput({ product, onSave }: { product: Product; onSave: (price: number) => void }) {
  const [value, setValue] = useState(product.price.toFixed(2));
  const [prevPrice, setPrevPrice] = useState(product.price);
  if (product.price !== prevPrice) {
    setPrevPrice(product.price);
    setValue(product.price.toFixed(2));
  }

  function commit() {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return setValue(product.price.toFixed(2));
    if (Math.round(n * 100) / 100 !== product.price) onSave(n);
  }

  return (
    <div className="flex items-center gap-1">
      <span className="text-stone">$</span>
      <input
        inputMode="decimal"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
        aria-label={`Price of ${product.name}`}
        className="w-20 rounded-xl bg-cream/70 px-2.5 py-2 tabular-nums ring-1 ring-black/5 outline-none focus:bg-white focus:ring-2 focus:ring-sage/50"
      />
      {product.compareAt ? <span className="text-xs text-stone line-through">{formatPrice(product.compareAt)}</span> : null}
    </div>
  );
}
