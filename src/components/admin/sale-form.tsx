"use client";

import { useMemo, useState, useTransition } from "react";
import { recordSale, type ActionState } from "@/app/admin/actions";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { Field, inputClass, Notice, Panel, SubmitButton } from "./ui";

export const CHANNELS = ["In person", "WhatsApp", "Instagram", "Facebook", "Phone call", "Market or pop-up", "Other"];
export const PAYMENTS = ["Cash", "Card", "Mobile money", "Bank transfer", "Other"];

type Line = { key: number; productId: string; variantId: string; quantity: string; unitPrice: string };

let nextKey = 1;
const emptyLine = (): Line => ({ key: nextKey++, productId: "", variantId: "", quantity: "1", unitPrice: "" });

/** Products grouped by brand for the picker, alphabetically. */
function groupProducts(products: Product[]) {
  const groups = new Map<string, Product[]>();
  for (const p of [...products].sort((a, b) => a.name.localeCompare(b.name))) {
    const brand = p.brandName || "No brand";
    groups.set(brand, [...(groups.get(brand) ?? []), p]);
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export function SaleForm({ products, today }: { products: Product[]; today: string }) {
  const [lines, setLines] = useState<Line[]>(() => [emptyLine()]);
  const [state, setState] = useState<ActionState>(null);
  const [pending, startTransition] = useTransition();

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const groups = useMemo(() => groupProducts(products), [products]);

  const total = lines.reduce((sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0);
  const units = lines.reduce((sum, l) => sum + (l.productId ? Number(l.quantity) || 0 : 0), 0);

  function change(key: number, patch: Partial<Line>) {
    setLines((all) =>
      all.map((l) => {
        if (l.key !== key) return l;
        const next = { ...l, ...patch };
        // Picking a product (or option) fills in its current price (editable for discounts).
        if (patch.productId !== undefined) {
          const p = byId.get(patch.productId);
          next.variantId = "";
          next.unitPrice = p ? p.price.toFixed(2) : "";
        }
        if (patch.variantId) {
          const p = byId.get(next.productId);
          const v = p?.variants?.find((x) => x.id === patch.variantId);
          next.unitPrice = (v?.price ?? p?.price ?? 0).toFixed(2);
        }
        return next;
      }),
    );
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const filled = lines.filter((l) => l.productId);
    startTransition(async () => {
      const res = await recordSale({
        soldOn: String(fd.get("soldOn") ?? ""),
        channel: String(fd.get("channel") ?? ""),
        payment: String(fd.get("payment") ?? ""),
        customer: String(fd.get("customer") ?? ""),
        notes: String(fd.get("notes") ?? ""),
        items: filled.map((l) => ({
          productId: l.productId,
          variantId: l.variantId || null,
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice),
        })),
      });
      // On success the action redirects to the sales list.
      setState(res);
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-3 xl:grid-cols-[1fr_340px]">
      <div className="space-y-3">
        <Panel title="Products sold" description="Stock goes down by these amounts as soon as you save.">
          <div className="space-y-3">
            {lines.map((l, i) => {
              const product = byId.get(l.productId);
              const options = product?.variants ?? [];
              const variant = options.find((v) => v.id === l.variantId);
              // Stock of the chosen option, or of the product when it has no options.
              const stock = options.length ? variant?.stock : product?.stock;
              const qty = Number(l.quantity) || 0;
              const tooMany = stock != null && qty > stock;
              const needsOption = options.length > 0 && !variant;
              return (
                <div key={l.key} className="rounded-2xl bg-cream/50 p-3 ring-1 ring-black/[0.04] sm:p-4">
                  <div className="grid gap-3 sm:grid-cols-[1fr_96px_128px_auto] sm:items-end">
                    <Field label={`Product ${lines.length > 1 ? i + 1 : ""}`.trim()}>
                      <select
                        value={l.productId}
                        onChange={(e) => change(l.key, { productId: e.target.value })}
                        className={`${inputClass} bg-white`}
                        required={i === 0}
                      >
                        <option value="">Choose a product…</option>
                        {groups.map(([brand, list]) => (
                          <optgroup key={brand} label={brand}>
                            {list.map((p) => (
                              <option key={p.id} value={p.id} disabled={p.stock === 0}>
                                {p.name}
                                {p.size ? ` · ${p.size}` : ""}
                                {p.stock == null ? "" : p.stock === 0 ? " (out of stock)" : ` (${p.stock} left)`}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </Field>
                    <Field label="Quantity">
                      <input
                        inputMode="numeric"
                        value={l.quantity}
                        onChange={(e) => change(l.key, { quantity: e.target.value.replace(/[^0-9]/g, "") })}
                        className={`${inputClass} bg-white text-center tabular-nums`}
                        aria-invalid={tooMany}
                      />
                    </Field>
                    <Field label="Price each">
                      <div className="relative">
                        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-stone">$</span>
                        <input
                          inputMode="decimal"
                          value={l.unitPrice}
                          placeholder="0.00"
                          onChange={(e) => change(l.key, { unitPrice: e.target.value.replace(/[^0-9.]/g, "") })}
                          className={`${inputClass} bg-white pl-8 tabular-nums`}
                        />
                      </div>
                    </Field>
                    <button
                      type="button"
                      onClick={() => setLines((all) => (all.length > 1 ? all.filter((x) => x.key !== l.key) : [emptyLine()]))}
                      className="h-11 rounded-full px-4 text-sm text-stone transition hover:bg-white hover:text-[#8a3b22]"
                      aria-label={`Remove product ${i + 1}`}
                    >
                      Remove
                    </button>
                  </div>
                  {options.length > 0 && (
                    <div className="mt-3">
                      <p className="mb-1.5 px-1 text-sm">{product?.variantType || "Option"}</p>
                      <div className="flex flex-wrap gap-2">
                        {options.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            disabled={v.stock === 0}
                            onClick={() => change(l.key, { variantId: v.id })}
                            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ring-1 transition disabled:opacity-40 ${
                              l.variantId === v.id ? "bg-moss text-white ring-moss" : "bg-white ring-black/10 hover:ring-sage"
                            }`}
                          >
                            {v.swatch && <span className="size-4 rounded-full ring-1 ring-black/10" style={{ background: v.swatch }} />}
                            {v.name}
                            <span className={`text-xs ${l.variantId === v.id ? "text-white/70" : "text-stone"}`}>
                              {v.stock == null ? "" : v.stock === 0 ? "out" : `${v.stock} left`}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {product && (
                    <p className={`mt-2 px-1 text-xs ${tooMany || needsOption ? "text-[#8a3b22]" : "text-stone"}`}>
                      {needsOption
                        ? `Choose the ${(product.variantType || "option").toLowerCase()} sold.`
                        : tooMany
                          ? `Only ${stock} in stock. Lower the quantity or restock first.`
                          : stock == null
                            ? "Stock not counted yet, so it won't go down. Set a count on the Inventory page."
                            : `${stock - qty} left after this sale.`}
                      {qty > 0 && Number(l.unitPrice) >= 0 && (
                        <span className="float-right text-ink-soft tabular-nums">{formatPrice(qty * (Number(l.unitPrice) || 0))}</span>
                      )}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setLines((all) => [...all, emptyLine()])}
            className="mt-3 rounded-full px-5 py-2.5 text-sm text-moss ring-1 ring-sage/40 transition hover:bg-mist"
          >
            + Add another product
          </button>
        </Panel>

        <Panel title="Sale details">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Date">
              <input type="date" name="soldOn" defaultValue={today} max={today} required className={inputClass} />
            </Field>
            <Field label="Sold through">
              <select name="channel" defaultValue="In person" className={inputClass}>
                {CHANNELS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Payment">
              <select name="payment" defaultValue="Cash" className={inputClass}>
                {PAYMENTS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Customer" hint="Optional: a name or phone number" className="sm:col-span-3">
              <input name="customer" maxLength={120} className={inputClass} />
            </Field>
            <Field label="Notes" hint="Optional: delivery, discount reason…" className="sm:col-span-3">
              <textarea name="notes" maxLength={500} rows={2} className={`${inputClass} resize-y`} />
            </Field>
          </div>
        </Panel>
      </div>

      <div className="xl:sticky xl:top-5 xl:self-start">
        <Panel title="Summary">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone">Units</dt>
              <dd className="tabular-nums">{units}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-black/5 pt-3">
              <dt className="text-stone">Total</dt>
              <dd className="font-serif text-4xl tabular-nums">{formatPrice(total)}</dd>
            </div>
          </dl>
          <div className="mt-5 space-y-3">
            <Notice state={state} />
            <SubmitButton pending={pending} pendingText="Recording…" className="w-full">
              Record sale
            </SubmitButton>
          </div>
        </Panel>
      </div>
    </form>
  );
}
