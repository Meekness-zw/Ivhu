"use client";

import { useState } from "react";
import { useCart } from "@/components/cart-provider";
import { ArrowRight, Minus, Plus } from "@/components/icons";

export function AddToBag({
  slug,
  inStock,
  variant,
  needsOption,
}: {
  slug: string;
  inStock: boolean;
  /** The chosen option id, for products with options. */
  variant?: string;
  /** Set while an option still has to be picked: shown on the disabled button. */
  needsOption?: string;
}) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);

  if (!inStock) {
    return (
      <div className="mt-10 flex h-14 items-center justify-center rounded-full bg-sand text-ink-soft">
        Sold out, back soon
      </div>
    );
  }

  return (
    <div className="mt-10 flex gap-3">
      <div className="flex h-14 items-center rounded-full ring-1 ring-black/10">
        <button
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          className="grid size-12 place-items-center rounded-full hover:bg-cream"
          aria-label="Decrease quantity"
        >
          <Minus width={16} height={16} />
        </button>
        <span className="w-6 text-center tabular-nums">{qty}</span>
        <button
          onClick={() => setQty((q) => q + 1)}
          className="grid size-12 place-items-center rounded-full hover:bg-cream"
          aria-label="Increase quantity"
        >
          <Plus width={16} height={16} />
        </button>
      </div>
      <button
        onClick={() => {
          add(slug, qty, variant);
          setQty(1);
        }}
        disabled={!!needsOption}
        className="group flex h-14 flex-1 items-center justify-between rounded-full bg-ink pr-2 pl-7 text-white transition duration-300 hover:bg-moss disabled:bg-ink/40"
      >
        {needsOption ?? "Add to bag"}
        <span className="grid size-10 place-items-center rounded-full bg-white text-ink transition group-hover:translate-x-0.5">
          <ArrowRight />
        </span>
      </button>
    </div>
  );
}
