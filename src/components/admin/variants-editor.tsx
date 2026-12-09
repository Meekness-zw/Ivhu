"use client";

import { useState } from "react";
import type { Variant } from "@/lib/types";
import { inputClass, Panel } from "./ui";

/** Common option types. "Colour" and "Shade" show colour circles on the site. */
export const VARIANT_TYPES = ["Size", "Colour", "Shade", "Scent", "Flavour", "Finish", "Skin type", "Pack"];
export const isColourType = (type: string) => /colou?r|shade/i.test(type);

type Row = { key: number; id?: string; name: string; swatch: string; price: string; stock: string };

let nextKey = 1;
const toRow = (v?: Variant): Row => ({
  key: nextKey++,
  id: v?.id,
  name: v?.name ?? "",
  swatch: v?.swatch ?? "#c9a27e",
  price: v?.price == null ? "" : v.price.toFixed(2),
  stock: v?.stock == null ? "" : String(v.stock),
});

/**
 * Sizes, colours, scents... for one product. Sends hidden "variantType" and "variants" (JSON) fields
 * with the product form. Calls onChange with the number of options so the form can lock the stock field.
 */
export function VariantsEditor({
  type: initialType,
  variants,
  basePrice,
  onCountChange,
}: {
  type: string;
  variants: Variant[];
  basePrice: string;
  onCountChange: (count: number, totalStock: number | null) => void;
}) {
  const [type, setType] = useState(initialType || "");
  const [custom, setCustom] = useState(initialType && !VARIANT_TYPES.includes(initialType) ? initialType : "");
  const [rows, setRows] = useState<Row[]>(() => variants.map(toRow));

  const effectiveType = type === "other" ? custom.trim() : type;
  const colours = isColourType(effectiveType);
  const filled = rows.filter((r) => r.name.trim());

  function update(next: Row[]) {
    setRows(next);
    const counted = next.filter((r) => r.name.trim() && r.stock !== "");
    onCountChange(
      next.filter((r) => r.name.trim()).length,
      counted.length ? counted.reduce((n, r) => n + Number(r.stock), 0) : null,
    );
  }

  const selectValue = type && !VARIANT_TYPES.includes(type) && type !== "other" ? "other" : type;

  return (
    <Panel
      title="Options"
      description="Sizes, colours, scents… Each option has its own stock. Leave this off if the product comes in one version."
    >
      <input type="hidden" name="variantType" value={rows.length ? effectiveType : ""} />
      <input
        type="hidden"
        name="variants"
        value={JSON.stringify(
          type
            ? filled.map((r) => ({ id: r.id, name: r.name, swatch: colours ? r.swatch : "", price: r.price, stock: r.stock }))
            : [],
        )}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm">This product comes in different</span>
          <select
            value={selectValue}
            onChange={(e) => {
              setType(e.target.value);
              if (e.target.value && !rows.length) update([toRow(), toRow()]);
              if (!e.target.value) update([]);
            }}
            className={inputClass}
          >
            <option value="">No options (one version)</option>
            {VARIANT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "Pack" ? "Pack sizes" : t === "Skin type" ? "Skin types" : `${t}s`}
              </option>
            ))}
            <option value="other">Something else…</option>
          </select>
        </label>
        {selectValue === "other" && (
          <label className="block">
            <span className="mb-1.5 block text-sm">What are the options called?</span>
            <input
              value={custom}
              onChange={(e) => {
                setCustom(e.target.value);
                setType("other");
              }}
              placeholder="e.g. Strength"
              maxLength={30}
              className={inputClass}
            />
          </label>
        )}
      </div>

      {type && (
        <div className="mt-5">
          <div className="hidden gap-3 px-1 pb-2 text-xs text-stone sm:grid sm:grid-cols-[1fr_120px_96px_72px]">
            <span>{effectiveType || "Option"}</span>
            <span>Price (optional)</span>
            <span>In stock</span>
            <span />
          </div>
          <ul className="space-y-2">
            {rows.map((r, i) => (
              <li key={r.key} className="grid items-center gap-2 rounded-2xl bg-cream/50 p-2 sm:grid-cols-[1fr_120px_96px_72px] sm:gap-3 sm:bg-transparent sm:p-0">
                <div className="flex items-center gap-2">
                  {colours && (
                    <label
                      className="relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full ring-1 ring-black/10"
                      title="Pick the colour"
                    >
                      <span className="size-7 rounded-full ring-1 ring-black/10" style={{ background: r.swatch }} />
                      <input
                        type="color"
                        value={r.swatch}
                        onChange={(e) => update(rows.map((x) => (x.key === r.key ? { ...x, swatch: e.target.value } : x)))}
                        className="absolute inset-0 cursor-pointer opacity-0"
                        aria-label={`Colour of option ${i + 1}`}
                      />
                    </label>
                  )}
                  <input
                    value={r.name}
                    onChange={(e) => update(rows.map((x) => (x.key === r.key ? { ...x, name: e.target.value } : x)))}
                    placeholder={colours ? "e.g. Rose" : effectiveType === "Size" ? "e.g. 50ML" : "e.g. Vanilla"}
                    maxLength={60}
                    aria-label={`Name of option ${i + 1}`}
                    className={inputClass}
                  />
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-stone">$</span>
                  <input
                    inputMode="decimal"
                    value={r.price}
                    placeholder={basePrice || "0.00"}
                    onChange={(e) => update(rows.map((x) => (x.key === r.key ? { ...x, price: e.target.value.replace(/[^0-9.]/g, "") } : x)))}
                    aria-label={`Price of option ${i + 1}`}
                    className={`${inputClass} pl-8 tabular-nums`}
                  />
                </div>
                <input
                  inputMode="numeric"
                  value={r.stock}
                  placeholder="–"
                  onChange={(e) => update(rows.map((x) => (x.key === r.key ? { ...x, stock: e.target.value.replace(/[^0-9]/g, "") } : x)))}
                  aria-label={`Units of option ${i + 1} in stock`}
                  className={`${inputClass} text-center tabular-nums`}
                />
                <button
                  type="button"
                  onClick={() => update(rows.filter((x) => x.key !== r.key))}
                  className="h-11 rounded-full text-sm text-stone transition hover:bg-[#f6dcd3] hover:text-[#8a3b22]"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => update([...rows, toRow()])}
            className="mt-3 rounded-full px-5 py-2.5 text-sm text-moss ring-1 ring-sage/40 transition hover:bg-mist"
          >
            + Add {colours ? "a colour" : "an option"}
          </button>
          <p className="mt-3 text-xs text-stone">
            Leave the price empty to use the product price. Options at 0 in stock are hidden on the site; the product hides
            when every option is out.
          </p>
        </div>
      )}
    </Panel>
  );
}
