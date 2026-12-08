"use client";

import { useRef, useState } from "react";
import { ProductCard } from "./product-card";
import { LiquidTabs } from "./liquid-tabs";
import { ArrowLeft, ArrowRight } from "./icons";
import type { Product } from "@/lib/types";

const allTabs = [
  { label: "Best sellers", filter: (p: Product) => !!p.bestSeller },
  { label: "New in", filter: (p: Product) => !!p.isNew },
  { label: "All products", filter: () => true },
];

export function BestSellers({ products }: { products: Product[] }) {
  // Hide tabs that would be empty (e.g. nothing marked "new" yet).
  const tabs = allTabs.filter((t) => products.some(t.filter));
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const list = products.filter((tabs[active] ?? allTabs[2]).filter);

  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section id="best-sellers" className="scroll-mt-24 px-3 pt-3 sm:px-5">
      <div className="mx-auto max-w-[1400px] rounded-[36px] bg-white px-4 py-8 sm:px-8 sm:py-10">
        <div className="flex flex-col gap-5 px-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-lg">/ Products</p>
          <div className="no-scrollbar -mx-2 overflow-x-auto px-2">
            <LiquidTabs activeKey={tabs[active]?.label ?? ""} className="gap-1 p-1">
              <div role="tablist" className="contents">
                {tabs.map((t, i) => (
                  <button
                    key={t.label}
                    role="tab"
                    data-liquid-key={t.label}
                    aria-selected={i === active}
                    onClick={() => {
                      setActive(i);
                      track.current?.scrollTo({ left: 0 });
                    }}
                    className={`shrink-0 rounded-full px-4 py-2 text-sm transition-colors duration-300 ${
                      i === active ? "text-white delay-150" : "text-stone hover:text-ink"
                    }`}
                  >
                    <sup className="mr-1 text-[9px] opacity-70">0{i + 1}</sup>
                    {t.label}
                  </button>
                ))}
              </div>
            </LiquidTabs>
          </div>
        </div>

        <div data-reveal className="mx-auto mt-14 max-w-4xl px-2 text-center">
          <p className="text-sm tracking-[0.04em] uppercase">Shop our best-sellers</p>
          <h2 className="mt-4 text-3xl leading-[1.1] tracking-[-0.025em] text-balance sm:text-5xl">
            Clinically gentle, traceable and <span className="font-serif italic">botanical</span> formulas
            that bring skin back to its roots
          </h2>
        </div>

        <div className="mt-8 flex justify-end gap-1.5 px-2">
          <button
            onClick={() => scroll(-1)}
            className="grid size-10 place-items-center rounded-full bg-sand text-ink/60 transition hover:text-ink"
            aria-label="Scroll left"
          >
            <ArrowLeft width={18} height={18} />
          </button>
          <button
            onClick={() => scroll(1)}
            className="grid size-10 place-items-center rounded-full bg-ink text-white transition hover:bg-moss"
            aria-label="Scroll right"
          >
            <ArrowRight width={18} height={18} />
          </button>
        </div>

        <div
          ref={track}
          key={active}
          className="no-scrollbar animate-fade-in mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1"
        >
          {list.map((p, i) => (
            <ProductCard
              key={p.slug}
              product={p}
              index={i}
              columns={3}
              className="w-[82%] shrink-0 snap-start sm:w-[calc(50%-6px)] lg:w-[calc(33.333%-8px)]"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
