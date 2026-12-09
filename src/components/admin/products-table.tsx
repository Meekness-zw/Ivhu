"use client";

import Link from "next/link";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteProduct, updateProductQuick } from "@/app/admin/actions";
import { ProductVisual } from "@/components/product-visual";
import { formatPrice, LOW_STOCK } from "@/lib/format";
import type { Brand, Category, Product } from "@/lib/types";
import { inputClass, Toggle } from "./ui";

type Patch = Partial<Pick<Product, "price" | "published" | "inStock" | "bestSeller" | "isNew" | "brand" | "stock">>;

export function ProductsTable({
  products,
  categories,
  brands,
  inventory,
}: {
  products: Product[];
  categories: Category[];
  brands: Brand[];
  /** True once the inventory database update has been run. */
  inventory: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [stockFilter, setStockFilter] = useState<"" | "low" | "out" | "uncounted">("");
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
      (!stockFilter ||
        (stockFilter === "out" && (p.stock === 0 || (p.stock == null && !p.inStock))) ||
        (stockFilter === "low" && p.stock != null && p.stock > 0 && p.stock <= LOW_STOCK) ||
        (stockFilter === "uncounted" && p.stock == null)) &&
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
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products"
          aria-label="Search products"
          className={`${inputClass} sm:max-w-xs`}
        />
        {brands.length > 0 && (
          <select value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="Filter by brand" className={`${inputClass} sm:max-w-[220px]`}>
            <option value="">All brands</option>
            {brands.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        )}
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by product type" className={`${inputClass} sm:max-w-[220px]`}>
          <option value="">All product types</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        {inventory && (
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
            aria-label="Filter by stock"
            className={`${inputClass} sm:max-w-[200px]`}
          >
            <option value="">All stock levels</option>
            <option value="low">Running low ({LOW_STOCK} or fewer)</option>
            <option value="out">Out of stock</option>
            <option value="uncounted">Not counted yet</option>
          </select>
        )}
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
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="text-xs whitespace-nowrap text-stone">
              <tr className="border-b border-black/5">
                <th className="min-w-[230px] py-3 pr-4 pl-4 font-normal">Product</th>
                {brands.length > 0 && <th className="px-4 py-3 font-normal">Brand</th>}
                <th className="px-4 py-3 font-normal">Price</th>
                {inventory && <th className="px-4 py-3 font-normal">Stock</th>}
                <th className={toggleCol}>Live</th>
                {!inventory && <th className={toggleCol}>In stock</th>}
                <th className={toggleCol}>Best seller</th>
                <th className={toggleCol}>New</th>
                <th className="py-3 pr-4 pl-4 font-normal" />
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {visible.map((p) => (
                <tr key={p.id} className={`transition ${p.published ? "" : "opacity-60"}`}>
                  <td className="py-3 pr-4 pl-4">
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 hover:underline">
                      <ProductVisual product={p} className="size-12 shrink-0 rounded-xl" sizes="48px" />
                      <span className="min-w-0">
                        <span className="line-clamp-2">{p.name}</span>
                        <span className="text-xs text-stone">
                          {[categoryName.get(p.category) ?? "No type", p.size].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </Link>
                  </td>
                  {brands.length > 0 && (
                    <td className="px-4 py-3">
                      <select
                        value={p.brand}
                        onChange={(e) => update(p, { brand: e.target.value })}
                        aria-label={`Brand of ${p.name}`}
                        className={`w-40 rounded-xl py-2 pl-3 ring-1 outline-none focus:ring-2 focus:ring-sage/50 ${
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
                  <td className="px-4 py-3">
                    <PriceInput product={p} onSave={(price) => update(p, { price })} />
                  </td>
                  {inventory && (
                    <td className="px-4 py-3">
                      {p.variants?.length ? (
                        <Link
                          href="/admin/inventory"
                          className="inline-flex items-center gap-2 rounded-xl bg-cream/70 px-3 py-2 text-sm ring-1 ring-black/5 hover:bg-mist"
                          title="Set stock for each option on the Inventory page"
                        >
                          <span className="tabular-nums">{p.stock ?? "–"}</span>
                          <span className="text-xs text-stone">{p.variants.length} options</span>
                        </Link>
                      ) : (
                        <StockInput product={p} onSave={(stock) => update(p, { stock })} />
                      )}
                    </td>
                  )}
                  <td className={toggleCell}>
                    <Toggle label={`Show ${p.name} in store`} hideLabel checked={p.published} onChange={(v) => update(p, { published: v })} />
                  </td>
                  {!inventory && (
                    <td className={toggleCell}>
                      <Toggle label={`${p.name} in stock`} hideLabel checked={p.inStock} onChange={(v) => update(p, { inStock: v })} />
                    </td>
                  )}
                  <td className={toggleCell}>
                    <Toggle label={`${p.name} best seller`} hideLabel checked={!!p.bestSeller} onChange={(v) => update(p, { bestSeller: v })} />
                  </td>
                  <td className={toggleCell}>
                    <Toggle label={`${p.name} new`} hideLabel checked={!!p.isNew} onChange={(v) => update(p, { isNew: v })} />
                  </td>
                  <td className="py-3 pr-4 pl-2">
                    <div className="flex justify-end gap-1.5">
                      <Link
                        href={`/admin/products/${p.id}`}
                        title="Edit"
                        aria-label={`Edit ${p.name}`}
                        className="grid size-9 place-items-center rounded-full ring-1 ring-black/10 transition hover:bg-mist hover:text-moss"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />
                        </svg>
                      </Link>
                      <button
                        onClick={() => remove(p)}
                        title="Delete"
                        aria-label={`Delete ${p.name}`}
                        className="grid size-9 place-items-center rounded-full text-[#8a3b22] transition hover:bg-[#f6dcd3]"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10.5 11v5.5M13.5 11v5.5" />
                        </svg>
                      </button>
                    </div>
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

const toggleCol = "w-[84px] px-2 py-3 text-center font-normal";
const toggleCell = "w-[84px] px-2 py-3 text-center [&>label]:align-middle";

/** Edit the units on hand in place. Empty = not counted yet. Saves on Enter or when leaving the field. */
function StockInput({ product, onSave }: { product: Product; onSave: (stock: number | null) => void }) {
  const current = product.stock ?? null;
  const [value, setValue] = useState(current === null ? "" : String(current));
  const [prev, setPrev] = useState(current);
  if (current !== prev) {
    setPrev(current);
    setValue(current === null ? "" : String(current));
  }

  function commit() {
    const raw = value.trim();
    if (raw === "") return current !== null && onSave(null);
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0) return setValue(current === null ? "" : String(current));
    if (n !== current) onSave(n);
  }

  const tone =
    current === 0
      ? "bg-[#f6dcd3]/70 text-[#8a3b22] ring-[#8a3b22]/20"
      : current !== null && current <= LOW_STOCK
        ? "bg-[#f7ead0] text-[#7a5418] ring-[#7a5418]/15"
        : "bg-cream/70 ring-black/5";
  const note = current === 0 ? "Hidden" : current !== null && current <= LOW_STOCK ? "Low" : "";

  return (
    <div className="flex items-center gap-2">
      <input
        inputMode="numeric"
        value={value}
        placeholder="–"
        title={current === null ? "Not counted yet. Type how many you have." : undefined}
        onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
        aria-label={`Units of ${product.name} in stock`}
        className={`w-16 rounded-xl px-3 py-2 text-center tabular-nums ring-1 outline-none focus:bg-white focus:ring-2 focus:ring-sage/50 ${tone}`}
      />
      <span className="w-11 text-xs text-stone">{note}</span>
    </div>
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
    <div className="flex items-center gap-1.5 whitespace-nowrap">
      <span className="text-stone">$</span>
      <input
        inputMode="decimal"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
        aria-label={`Price of ${product.name}`}
        className="w-20 rounded-xl bg-cream/70 px-3 py-2 tabular-nums ring-1 ring-black/5 outline-none focus:bg-white focus:ring-2 focus:ring-sage/50"
      />
      {product.compareAt ? <span className="text-xs text-stone line-through">{formatPrice(product.compareAt)}</span> : null}
    </div>
  );
}
