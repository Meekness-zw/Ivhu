"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProductVisual } from "./product-visual";
import { useCart } from "./cart-provider";
import { ArrowLeft, ArrowRight, Bag } from "./icons";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";

export type ResolvedSlide = {
  slug: string;
  product: Product;
  blurb: string;
  type: string;
  usedFor: string;
};

type HeroProps = {
  eyebrow: string;
  /** Words wrapped in *stars* render in the italic serif. */
  headline: string;
  subtext: string;
  slides: ResolvedSlide[];
  counts: { label: string; href: string; count: number }[];
};

/** A small hand-drawn sprig: a curved stem with three leaves. */
function Sprig({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" aria-hidden className={className}>
      <path d="M2.5 13.5C6 11 9 7.5 13.5 2.5" />
      <path d="M6 10.4c-.2-2 .6-3.4 2.3-4.1.3 1.9-.5 3.3-2.3 4.1Z" fill="currentColor" fillOpacity=".25" />
      <path d="M9.4 6.6c.1-1.9 1.1-3.1 2.9-3.5 0 1.9-1 3.1-2.9 3.5Z" fill="currentColor" fillOpacity=".25" />
      <path d="M5.6 11c1.7-.9 3.3-.7 4.6.5-1.6 1-3.2.8-4.6-.5Z" fill="currentColor" fillOpacity=".25" />
    </svg>
  );
}

/** "Unlock the glow *that's already* yours" → words with a serif flag. */
function parseHeadline(text: string) {
  return text.split(/(\*[^*]+\*)/).flatMap((part) => {
    const serif = part.startsWith("*") && part.endsWith("*") && part.length > 2;
    return (serif ? part.slice(1, -1) : part)
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => ({ text: word, serif }));
  });
}

export function Hero({ eyebrow, headline: headlineText, subtext, slides, counts }: HeroProps) {
  const headline = parseHeadline(headlineText);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const { add } = useCart();
  const slide = slides[index % slides.length];

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % slides.length), 6000);
    return () => clearTimeout(t);
  }, [index, paused, slides.length]);

  const go = (dir: 1 | -1) => setIndex((i) => (i + dir + slides.length) % slides.length);

  return (
    <section
      className="px-3 pt-3 sm:px-5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mx-auto grid max-w-[1400px] overflow-hidden rounded-[36px] bg-white lg:min-h-[680px] lg:grid-cols-[1fr_1.05fr]">
        {/* Copy */}
        <div className="flex flex-col px-6 pt-14 pb-6 sm:px-10 lg:pt-10 lg:pb-8">
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            {/* Editorial label: hairlines draw outwards, a sprig either side */}
            <p className="animate-fade-up flex items-center gap-3 text-moss">
              <span aria-hidden className="animate-line-grow h-px w-10 origin-right bg-gradient-to-l from-sage to-transparent sm:w-20" />
              <Sprig className="h-5 w-5 text-sage" />
              <span className="text-xs font-semibold tracking-[0.32em] uppercase sm:text-[13px]">{eyebrow}</span>
              <Sprig className="h-5 w-5 -scale-x-100 text-sage" />
              <span aria-hidden className="animate-line-grow h-px w-10 origin-left bg-gradient-to-r from-sage to-transparent sm:w-20" />
            </p>
            <h1 className="mt-5 max-w-xl text-[44px] leading-[1.02] tracking-[-0.03em] sm:text-6xl lg:text-[72px]">
              {headline.map((w, i) => (
                <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                  <span
                    className={`animate-fade-up inline-block ${w.serif ? "font-serif italic" : ""}`}
                    style={{ animationDelay: `${120 + i * 70}ms` }}
                  >
                    {w.text}
                  </span>
                  {i < headline.length - 1 && "\u00a0"}
                </span>
              ))}
            </h1>
            <p className="animate-fade-up mt-6 max-w-sm text-ink-soft [animation-delay:600ms]">
              {subtext}
            </p>
          </div>

          <div className="mt-10 flex flex-col-reverse items-center gap-6 sm:flex-row sm:items-end sm:justify-between">
            <Link
              href="/shop"
              className="group inline-flex items-center gap-4 rounded-full bg-ink py-1.5 pr-1.5 pl-7 text-white transition duration-300 hover:bg-moss"
            >
              Start shopping
              <span className="grid size-10 place-items-center rounded-full bg-white text-ink transition group-hover:translate-x-0.5">
                <ArrowRight />
              </span>
            </Link>

            <div className="flex flex-col items-center gap-3 sm:items-end">
              <p key={index} className="animate-fade-in max-w-[240px] text-center text-sm leading-snug text-ink-soft sm:text-right">
                / {slide.blurb}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => go(-1)}
                  className="grid size-9 place-items-center rounded-full bg-sand text-ink/60 transition hover:text-ink"
                  aria-label="Previous product"
                >
                  <ArrowLeft width={16} height={16} />
                </button>
                <button
                  onClick={() => go(1)}
                  className="grid size-9 place-items-center rounded-full bg-ink text-white transition hover:bg-moss"
                  aria-label="Next product"
                >
                  <ArrowRight width={16} height={16} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Visual */}
        <div
          className="relative min-h-[460px] overflow-hidden transition-colors duration-700 sm:min-h-[560px]"
          style={{ background: slide.product.visual.bg }}
        >
          {slides.map((s, i) => (
            <ProductVisual
              key={i}
              product={s.product}
              scale={1.18}
              motion="float"
              priority={i === 0}
              className={`absolute inset-0 transition-all duration-700 ease-out ${
                i === index ? "scale-100 opacity-100" : "pointer-events-none scale-[1.04] opacity-0"
              }`}
            />
          ))}

          {/* Drifting light, like sun through leaves */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="animate-drift absolute -top-20 -left-16 size-80 rounded-full bg-white/40 blur-3xl" />
            <div className="animate-drift-slow absolute -right-10 bottom-10 size-72 rounded-full bg-white/30 blur-3xl" />
          </div>

          {/* Category counts */}
          <div className="absolute top-8 right-8 text-right text-xl leading-tight tracking-tight text-ink/70">
            {counts.map((c) => (
              <Link key={c.href} href={c.href} className="block transition hover:text-ink">
                {c.label}
                <sup className="ml-0.5 text-[10px]">{c.count}</sup>
              </Link>
            ))}
          </div>

          {/* Spec "window" card */}
          <div
            key={`spec-${index}`}
            className="animate-fade-up absolute top-1/2 left-5 hidden w-60 -translate-y-1/2 overflow-hidden rounded-xl bg-white/25 ring-1 ring-white/70 backdrop-blur-md sm:block lg:left-8"
          >
            <div className="flex items-center gap-1.5 bg-white px-3 py-2">
              <span className="size-2 rounded-full bg-[#ec6a5e]" />
              <span className="size-2 rounded-full bg-[#f4bf4f]" />
              <span className="size-2 rounded-full bg-[#61c554]" />
              <span className="flex-1 pr-6 text-center text-xs">ivhu</span>
            </div>
            <p className="px-4 pt-4 pb-14 text-2xl leading-[1.05] tracking-tight text-ink/80">{slide.product.name}</p>
            <div className="grid grid-cols-2 border-t border-white/70 text-xs">
              <div className="border-r border-white/70 px-4 py-3">
                <p className="text-ink/45">Type</p>
                <p className="text-ink/80">{slide.type}</p>
              </div>
              <div className="px-4 py-3">
                <p className="text-ink/45">Used for</p>
                <p className="text-ink/80">{slide.usedFor}</p>
              </div>
            </div>
          </div>

          {/* Floating product chip */}
          <div
            key={`chip-${index}`}
            className="animate-fade-up absolute right-5 bottom-5 left-5 flex items-center gap-3 rounded-full bg-white/85 p-1.5 pl-5 backdrop-blur-md [animation-delay:120ms] sm:left-auto"
          >
            <div className="min-w-0 flex-1 sm:w-40 sm:flex-none">
              <p className="truncate text-sm">{slide.product.name}</p>
              <p className="text-xs text-stone">
                {slide.product.size} · {formatPrice(slide.product.price)}
              </p>
            </div>
            <button
              onClick={() => add(slide.product.slug)}
              disabled={!slide.product.inStock}
              className="flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm text-white transition hover:bg-moss disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Bag width={16} height={16} /> {slide.product.inStock ? "Add" : "Sold out"}
            </button>
          </div>

          {/* Progress dots */}
          <div className="absolute top-9 left-8 flex gap-1.5">
            {slides.map((s, i) => (
              <button
                key={i}
                onClick={() => setIndex(i)}
                className={`h-1 rounded-full transition-all duration-700 ease-out ${i === index ? "w-8 bg-moss" : "w-3 bg-ink/20 hover:bg-ink/40"}`}
                aria-label={`Show ${s.product.name}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
