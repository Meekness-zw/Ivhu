"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ProductVisual } from "@/components/product-visual";
import type { Product } from "@/lib/types";

/** Size of the photo frame: small on phones, fits the screen height on larger screens. */
const FRAME = "w-full max-w-[260px] min-w-[220px] sm:max-w-[min(440px,calc((100vh-300px)*0.8))]";

/**
 * The product photo. With several photos it becomes a swipeable gallery with
 * small thumbnails underneath; with one, it's the single framed photo.
 */
export function ProductGallery({ product }: { product: Product }) {
  // Main photo first; the same photo is never shown twice.
  const photos = [...new Set([product.image, ...(product.images ?? [])])].filter((u): u is string => !!u);
  const strip = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const frameLook = "aspect-[4/5] rounded-[26px] shadow-[0_30px_60px_-35px_rgba(59,33,22,0.35)] ring-1 ring-black/[0.04]";

  if (photos.length < 2) {
    return (
      <ProductVisual product={product} priority motion="float" sizes="(min-width: 1024px) 460px, 85vw" className={`${FRAME} ${frameLook}`} />
    );
  }

  function go(i: number) {
    const el = strip.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }

  return (
    <div className={FRAME}>
      <div
        ref={strip}
        onScroll={(e) => {
          const el = e.currentTarget;
          setActive(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className={`no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain ${frameLook}`}
        style={{ background: product.visual.bg }}
        aria-roledescription="carousel"
        aria-label={`${product.name} photos`}
      >
        {photos.map((src, i) => (
          <div key={src} className="relative w-full shrink-0 snap-center" aria-label={`Photo ${i + 1} of ${photos.length}`}>
            <Image
              src={src}
              alt={i === 0 ? product.name : `${product.name}, photo ${i + 1}`}
              fill
              priority={i === 0}
              sizes="(min-width: 1024px) 460px, 85vw"
              className="object-cover"
            />
          </div>
        ))}
      </div>

      <div className="mt-4 flex justify-center gap-2">
        {photos.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => go(i)}
            aria-label={`Show photo ${i + 1}`}
            aria-current={active === i}
            className={`relative size-11 shrink-0 overflow-hidden rounded-xl transition duration-300 sm:size-12 ${
              active === i ? "ring-1 ring-ink ring-offset-2 ring-offset-white" : "opacity-60 hover:opacity-100"
            }`}
          >
            <Image src={src} alt="" fill sizes="48px" className="object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
