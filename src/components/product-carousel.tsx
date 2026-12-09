"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ProductVisual } from "./product-visual";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types";

/** Pixels per second the row drifts. */
const SPEED = 28;

/**
 * A row of small product cards that drifts slowly on its own, looping forever.
 * Pauses while hovered, focused or touched; shoppers can also swipe or scroll it.
 * Stays still for visitors who prefer reduced motion.
 */
export function ProductCarousel({ products }: { products: Product[] }) {
  const track = useRef<HTMLDivElement>(null);
  const firstSet = useRef<HTMLDivElement>(null);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const el = track.current;
    const set = firstSet.current;
    if (!el || !set) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Only loop when the cards don't all fit on screen.
    const check = () => setAnimate(!reduced.matches && set.scrollWidth > el.clientWidth);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    reduced.addEventListener("change", check);
    return () => {
      ro.disconnect();
      reduced.removeEventListener("change", check);
    };
  }, [products.length]);

  useEffect(() => {
    const el = track.current;
    const set = firstSet.current;
    if (!animate || !el || !set) return;

    let paused = false;
    let resumeTimer: ReturnType<typeof setTimeout> | undefined;
    let last = performance.now();
    let carry = 0; // sub-pixel progress (scrollLeft only takes whole pixels on some browsers)
    let frame = requestAnimationFrame(function tick(now) {
      const dt = Math.min(now - last, 100);
      last = now;
      if (!paused) {
        carry += (SPEED * dt) / 1000;
        const step = Math.floor(carry);
        if (step) {
          carry -= step;
          el.scrollLeft += step;
        }
      }
      // The cards are listed twice: jump back by one set to loop seamlessly.
      const loop = set.offsetWidth;
      if (el.scrollLeft >= loop) el.scrollLeft -= loop;
      frame = requestAnimationFrame(tick);
    });

    const pause = () => {
      paused = true;
      clearTimeout(resumeTimer);
    };
    const resumeSoon = () => {
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => (paused = false), 1800);
    };
    el.addEventListener("pointerenter", pause);
    el.addEventListener("pointerleave", resumeSoon);
    el.addEventListener("touchstart", pause, { passive: true });
    el.addEventListener("touchend", resumeSoon);
    el.addEventListener("focusin", pause);
    el.addEventListener("focusout", resumeSoon);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(resumeTimer);
      el.removeEventListener("pointerenter", pause);
      el.removeEventListener("pointerleave", resumeSoon);
      el.removeEventListener("touchstart", pause);
      el.removeEventListener("touchend", resumeSoon);
      el.removeEventListener("focusin", pause);
      el.removeEventListener("focusout", resumeSoon);
    };
  }, [animate]);

  return (
    <div
      ref={track}
      className="no-scrollbar -mx-3 overflow-x-auto px-3 [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)] sm:mx-0 sm:px-0"
    >
      <div className="flex w-max">
        <div ref={firstSet} className="flex gap-3 pr-3">
          {products.map((p) => (
            <MiniCard key={p.slug} product={p} />
          ))}
        </div>
        {/* Second copy for the seamless loop; hidden from screen readers and keyboard. */}
        {animate && (
          <div aria-hidden inert className="flex gap-3 pr-3">
            {products.map((p) => (
              <MiniCard key={p.slug} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MiniCard({ product }: { product: Product }) {
  const options = product.variants ?? [];
  const swatches = options.filter((v) => v.swatch);
  const prices = options.map((v) => v.price ?? product.price);
  const from = prices.length > 1 && Math.min(...prices) !== Math.max(...prices);

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block w-[176px] shrink-0 rounded-[24px] bg-white p-2 ring-1 ring-black/[0.04] transition duration-500 hover:-translate-y-1 sm:w-[212px]"
    >
      <div className="overflow-hidden rounded-[18px]">
        <ProductVisual
          product={product}
          sizes="212px"
          className="aspect-[4/5] w-full transition-transform duration-[1.2s] ease-out group-hover:scale-[1.05]"
        />
      </div>
      <div className="px-2 pt-3 pb-2">
        {product.brandName && <p className="truncate text-[10px] tracking-[0.18em] text-moss uppercase">{product.brandName}</p>}
        <p className="mt-0.5 truncate text-[15px] leading-snug">{product.name}</p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span className="text-sm text-ink-soft tabular-nums">
            {from && <span className="text-stone">From </span>}
            {formatPrice(from ? Math.min(...prices) : product.price)}
          </span>
          {swatches.length > 0 && (
            <span className="flex items-center gap-1">
              {swatches.slice(0, 4).map((v) => (
                <span key={v.id} className="size-3 rounded-full ring-1 ring-black/10" style={{ background: v.swatch ?? undefined }} />
              ))}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
