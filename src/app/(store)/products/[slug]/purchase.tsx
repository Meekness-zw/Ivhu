"use client";

import { useState, type ReactNode } from "react";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";
import { AddToBag } from "./add-to-bag";

const isColour = (type?: string) => /colou?r|shade/i.test(type ?? "");

/**
 * Price, option picker (colours as circles, everything else as simple pills) and the add-to-bag button.
 * children (the description) sit between the options and the button.
 */
export function Purchase({ product, children }: { product: Product; children: ReactNode }) {
  const options = product.variants ?? [];
  // Preselect when there's only one option.
  const [selected, setSelected] = useState(options.length === 1 ? options[0].id : "");
  const option = options.find((v) => v.id === selected);
  const price = option?.price ?? product.price;
  const prices = options.map((v) => v.price ?? product.price);
  const from = !option && prices.length > 1 && Math.min(...prices) !== Math.max(...prices);
  const colours = isColour(product.variantType);

  return (
    <>
      <div className="mt-8 flex items-center gap-3">
        <span className="text-3xl tracking-tight tabular-nums">
          {from && <span className="mr-1.5 text-base text-stone">From</span>}
          {formatPrice(from ? Math.min(...prices) : price)}
        </span>
        {product.compareAt && !option?.price && <span className="text-lg text-stone line-through">{formatPrice(product.compareAt)}</span>}
        {!options.length && product.size && <span className="ml-auto rounded-full px-3 py-1 text-xs ring-1 ring-black/10">{product.size}</span>}
      </div>

      {options.length > 0 && (
        <fieldset className="mt-7">
          <legend className="text-sm text-stone">
            {product.variantType || "Option"}
            {option && <span className="text-ink">: {option.name}</span>}
          </legend>
          <div className={`mt-3 flex flex-wrap ${colours ? "gap-2.5" : "gap-2"}`}>
            {options.map((v) =>
              colours ? (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelected(v.id)}
                  aria-label={v.name}
                  aria-pressed={selected === v.id}
                  title={v.name}
                  className={`grid size-9 place-items-center rounded-full transition duration-300 ${
                    selected === v.id ? "ring-1 ring-ink ring-offset-2 ring-offset-white" : "hover:scale-110"
                  }`}
                >
                  <span className="size-8 rounded-full ring-1 ring-black/10 ring-inset" style={{ background: v.swatch ?? "#d9cfc4" }} />
                </button>
              ) : (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelected(v.id)}
                  aria-pressed={selected === v.id}
                  className={`rounded-full px-4 py-2 text-sm transition duration-300 ${
                    selected === v.id ? "bg-ink text-white" : "ring-1 ring-black/10 hover:ring-ink/40"
                  }`}
                >
                  {v.name}
                </button>
              ),
            )}
          </div>
        </fieldset>
      )}

      {children}

      <AddToBag
        slug={product.slug}
        inStock={product.inStock}
        variant={option?.id}
        needsOption={options.length > 0 && !option ? `Choose a ${(product.variantType || "option").toLowerCase()}` : undefined}
      />
    </>
  );
}
