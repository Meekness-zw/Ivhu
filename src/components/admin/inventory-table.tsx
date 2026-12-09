"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateProductQuick, updateVariantStock } from "@/app/admin/actions";
import { ProductVisual } from "@/components/product-visual";
import { LOW_STOCK } from "@/lib/format";
import type { Product } from "@/lib/types";
import { inputClass } from "./ui";

type Level = "" | "low" | "out" | "uncounted";

const levelOf = (stock: number | null | undefined, inStock = true): Exclude<Level, ""> | "ok" =>
  stock == null ? (inStock ? "uncounted" : "out") : stock === 0 ? "out" : stock <= LOW_STOCK ? "low" : "ok";

/** Every product and option with its stock, editable in place. */
export function InventoryTable({ products }: { products: Product[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<Level>("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [, startTransition] = useTransition();

  type Change = { productId: string; variantId?: string; stock: number | null };
  const [optimistic, apply] = useOptimistic(products, (list, c: Change) =>
    list.map((p) => {
      if (p.id !== c.productId) return p;
      if (!c.variantId) return { ...p, stock: c.stock, inStock: c.stock === null || c.stock > 0 };
      const variants = (p.variants ?? []).map((v) => (v.id === c.variantId ? { ...v, stock: c.stock } : v));
      const counted = variants.filter((v) => v.stock != null);
      return { ...p, variants, stock: counted.length ? counted.reduce((n, v) => n + (v.stock ?? 0), 0) : null };
    }),
  );

  function save(product: Product, stock: number | null, variant?: { id: string; name: string }) {
    startTransition(async () => {
      apply({ productId: product.id, variantId: variant?.id, stock });
      const res = variant ? await updateVariantStock(variant.id, stock) : await updateProductQuick(product.id, { stock });
      const label = variant ? `${product.name} (${variant.name})` : product.name;
      setMessage(res?.ok ? { ok: true, text: `${label}: ${stock ?? "not counted"}` } : { ok: false, text: res?.message ?? "Couldn't save" });
      router.refresh();
    });
  }

  const matches = (p: Product) => {
    if (query && !`${p.name} ${p.brandName ?? ""}`.toLowerCase().includes(query.toLowerCase())) return false;
    if (!level) return true;
    const levels = p.variants?.length ? p.variants.map((v) => levelOf(v.stock)) : [levelOf(p.stock, p.inStock)];
    return levels.includes(level);
  };
  const visible = optimistic.filter(matches);

  return (
    <section className="rounded-[28px] bg-white p-3 ring-1 ring-black/[0.04] sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products or brands"
          aria-label="Search products"
          className={`${inputClass} sm:max-w-xs`}
        />
        <select value={level} onChange={(e) => setLevel(e.target.value as Level)} aria-label="Filter by stock" className={`${inputClass} sm:max-w-[240px]`}>
          <option value="">All stock levels</option>
          <option value="low">Running low ({LOW_STOCK} or fewer)</option>
          <option value="out">Out of stock</option>
          <option value="uncounted">Not counted yet</option>
        </select>
        {message && (
          <p role="status" key={message.text} className={`animate-fade-in text-sm sm:ml-auto ${message.ok ? "text-ink-soft" : "text-[#8a3b22]"}`}>
            {message.text}
          </p>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="py-16 text-center text-stone">Nothing matches.</p>
      ) : (
        <ul className="mt-4 divide-y divide-black/5">
          {visible.map((p) => (
            <li key={p.id} className="flex flex-col gap-3 px-1 py-4 sm:flex-row sm:items-start sm:gap-6 sm:px-3">
              <Link href={`/admin/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 hover:underline">
                <ProductVisual product={p} className="size-12 shrink-0 rounded-xl" sizes="48px" />
                <span className="min-w-0">
                  {p.brandName && <span className="block text-[10px] tracking-[0.18em] text-moss uppercase">{p.brandName}</span>}
                  <span className="line-clamp-2">{p.name}</span>
                  {!p.published && <span className="text-xs text-stone">Hidden from the store</span>}
                </span>
              </Link>

              {p.variants?.length ? (
                <div className="w-full sm:w-[360px]">
                  <p className="mb-2 text-xs text-stone">
                    {p.variantType || "Options"} · {p.stock ?? "–"} in total
                  </p>
                  <ul className="space-y-1.5">
                    {p.variants.map((v) => (
                      <li key={v.id} className="flex items-center gap-3">
                        {v.swatch && <span className="size-5 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: v.swatch }} />}
                        <span className="min-w-0 flex-1 truncate text-sm">{v.name}</span>
                        <StockField value={v.stock ?? null} label={`${p.name} ${v.name}`} onSave={(n) => save(p, n, v)} />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="flex w-full items-center gap-3 sm:w-[360px]">
                  <span className="flex-1 text-sm text-stone">{p.size || "One version"}</span>
                  <StockField value={p.stock ?? null} label={p.name} onSave={(n) => save(p, n)} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Number input that saves on Enter or when leaving the field. Empty = not counted. */
function StockField({ value, label, onSave }: { value: number | null; label: string; onSave: (n: number | null) => void }) {
  const [text, setText] = useState(value === null ? "" : String(value));
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    setPrev(value);
    setText(value === null ? "" : String(value));
  }
  const level = levelOf(value);
  const tone =
    level === "out"
      ? "bg-[#f6dcd3]/70 text-[#8a3b22] ring-[#8a3b22]/20"
      : level === "low"
        ? "bg-[#f7ead0] text-[#7a5418] ring-[#7a5418]/15"
        : "bg-cream/70 ring-black/5";

  function commit() {
    const raw = text.trim();
    if (raw === "") return value !== null && onSave(null);
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0) return setText(value === null ? "" : String(value));
    if (n !== value) onSave(n);
  }

  return (
    <span className="flex items-center gap-2">
      <span className="w-24 text-right text-xs whitespace-nowrap text-stone">
        {level === "out" ? "Out" : level === "low" ? "Low" : level === "uncounted" ? "Not counted" : ""}
      </span>
      <input
        inputMode="numeric"
        value={text}
        placeholder="–"
        onChange={(e) => setText(e.target.value.replace(/[^0-9]/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
        aria-label={`Units of ${label} in stock`}
        className={`w-20 rounded-xl px-3 py-2 text-center text-sm tabular-nums ring-1 outline-none focus:bg-white focus:ring-2 focus:ring-sage/50 ${tone}`}
      />
    </span>
  );
}
