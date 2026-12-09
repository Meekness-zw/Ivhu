"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "./cart-provider";
import { ProductVisual } from "./product-visual";
import { reveal } from "@/lib/reveal";
import { ArrowRight, Bag } from "./icons";
import { formatPrice, plural } from "@/lib/format";
import type { Product } from "@/lib/types";

type Props = {
  product: Product;
  className?: string;
  /** Position in a list: enables a staggered fade-in as the card scrolls into view. */
  index?: number;
  columns?: number;
};

export function ProductCard({ product, className = "", index, columns = 4 }: Props) {
  const { add } = useCart();
  const router = useRouter();
  const href = `/products/${product.slug}`;
  const options = product.variants ?? [];
  const swatches = options.filter((v) => v.swatch);
  const prices = options.map((v) => v.price ?? product.price);
  const from = prices.length > 1 && Math.min(...prices) !== Math.max(...prices);

  return (
    <article
      {...(index !== undefined ? reveal(index, 90, columns) : {})}
      className={`group @container rounded-[30px] bg-white p-2 ring-1 ring-black/[0.04] ${className}`}
    >
      <div className="relative overflow-hidden rounded-[24px]">
        <Link href={href} aria-label={product.name} className="block">
          <ProductVisual
            product={product}
            motion="hover"
            className="aspect-[4/5] w-full transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]"
          />
        </Link>

        {(!product.inStock || product.isNew || product.compareAt) && (
          <span
            className={`absolute top-4 left-4 rounded-full px-3 py-1 text-[11px] tracking-wide backdrop-blur ${
              product.inStock && !product.compareAt ? "bg-mist/90 text-moss" : "bg-white/80"
            }`}
          >
            {!product.inStock ? "Sold out" : product.compareAt ? "Sale" : "New"}
          </span>
        )}

        <button
          // With options (size, colour...) the shopper chooses on the product page first.
          onClick={() => (options.length ? router.push(href) : add(product.slug))}
          disabled={!product.inStock}
          className="absolute top-3 right-3 disabled:pointer-events-none disabled:opacity-40 grid size-11 place-items-center rounded-full bg-white text-ink shadow-sm transition duration-300 hover:scale-110 hover:rotate-[-8deg] hover:bg-moss hover:text-white active:scale-95"
          aria-label={`Add ${product.name} to bag`}
        >
          <Bag width={18} height={18} />
        </button>

        <div className="absolute inset-x-3 bottom-3 flex translate-y-1 items-center gap-2 transition duration-500 ease-out group-hover:translate-y-0">
          <Link
            href={href}
            className="flex flex-1 items-center justify-end rounded-full bg-white/55 py-1 pr-1 pl-4 text-sm text-ink/80 backdrop-blur-md transition hover:bg-white/85 @[16rem]:justify-between"
          >
            <span className="hidden @[16rem]:inline">Shop now</span>
            <span className="grid size-8 place-items-center rounded-full bg-white text-ink transition duration-300 group-hover:translate-x-0.5">
              <ArrowRight width={15} height={15} />
            </span>
          </Link>
          <span className="flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-sm text-white tabular-nums">
            {from && <span className="text-white/60">From</span>}
            {formatPrice(from ? Math.min(...prices) : product.price)}
            {product.compareAt && (
              <span className="hidden text-xs text-white/50 line-through @[19rem]:inline">
                {formatPrice(product.compareAt)}
              </span>
            )}
          </span>
        </div>
      </div>

      <Link href={href} className="mt-2 flex items-start justify-between gap-3 rounded-[22px] bg-cream/70 px-5 py-4 transition-colors duration-500 group-hover:bg-mist">
        <div className="min-w-0">
          {product.brandName && (
            <p className="truncate text-[10px] tracking-[0.18em] text-moss uppercase">{product.brandName}</p>
          )}
          <h3 className="truncate text-lg leading-snug tracking-tight">{product.name}</h3>
          <p className="truncate text-sm text-stone">{product.subtitle}</p>
        </div>
        {swatches.length > 0 ? (
          <span className="mt-1.5 flex shrink-0 items-center gap-1" aria-label={`${swatches.length} colours`}>
            {swatches.slice(0, 4).map((v) => (
              <span key={v.id} title={v.name} className="size-3.5 rounded-full ring-1 ring-black/10" style={{ background: v.swatch ?? undefined }} />
            ))}
            {swatches.length > 4 && <span className="text-[11px] text-stone">+{swatches.length - 4}</span>}
          </span>
        ) : options.length > 1 ? (
          <span className="mt-1 shrink-0 border-b border-ink text-xs font-medium">
            {options.length} {plural(product.variantType || "option")}
          </span>
        ) : (
          <span className="mt-1 shrink-0 border-b border-ink text-xs font-medium">{options[0]?.name ?? product.size}</span>
        )}
      </Link>
    </article>
  );
}
