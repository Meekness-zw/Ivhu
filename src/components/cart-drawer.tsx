"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useCart } from "./cart-provider";
import { ProductVisual } from "./product-visual";
import { ArrowRight, Close, Minus, Plus } from "./icons";
import { formatPrice } from "@/lib/format";

export function CartDrawer() {
  const { items, isOpen, closeCart, setQty, remove, subtotal, count, freeShippingThreshold } = useCart();

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCart();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, closeCart]);

  const remaining = Math.max(0, freeShippingThreshold - subtotal);
  const progress = freeShippingThreshold > 0 ? Math.min(1, subtotal / freeShippingThreshold) : 1;

  return (
    <div
      className={`fixed inset-0 z-50 ${isOpen ? "" : "pointer-events-none"}`}
      aria-hidden={!isOpen}
    >
      <div
        onClick={closeCart}
        className={`absolute inset-0 bg-ink/25 backdrop-blur-[2px] transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-label="Shopping bag"
        className={`absolute inset-y-2 right-2 flex w-[calc(100%-1rem)] max-w-md flex-col rounded-[28px] bg-white shadow-2xl transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${
          isOpen ? "translate-x-0" : "translate-x-[110%]"
        }`}
      >
        <header className="flex items-center justify-between px-6 pt-6 pb-4">
          <h2 className="text-xl tracking-tight">
            Your bag <span className="text-stone">({count})</span>
          </h2>
          <button
            onClick={closeCart}
            className="grid size-10 place-items-center rounded-full ring-1 ring-black/10 transition hover:bg-cream"
            aria-label="Close bag"
          >
            <Close />
          </button>
        </header>

        <div className="mx-6 rounded-2xl bg-mist p-4">
          <p className="text-sm text-ink-soft">
            {remaining > 0 ? (
              <>
                You&apos;re <span className="text-ink">{formatPrice(remaining)}</span> away from free delivery
              </>
            ) : (
              <>You&apos;ve unlocked free delivery ✦</>
            )}
          </p>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-sand">
            <div
              className="h-full rounded-full bg-sage transition-all duration-500"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>

        <div className="no-scrollbar mt-4 flex-1 overflow-y-auto px-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-serif text-4xl">Your bag is empty</p>
              <p className="mt-2 max-w-xs text-sm text-stone">
                Discover gentle, botanical formulas made to bring your skin back to its roots.
              </p>
              <Link
                href="/shop"
                onClick={closeCart}
                className="mt-6 inline-flex items-center gap-3 rounded-full bg-ink py-2 pr-2 pl-5 text-sm text-white"
              >
                Start shopping
                <span className="grid size-8 place-items-center rounded-full bg-white text-ink">
                  <ArrowRight width={16} height={16} />
                </span>
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-black/5">
              {items.map(({ key, product, option, price, qty }) => (
                <li key={key} className="flex gap-4 py-4">
                  <Link href={`/products/${product.slug}`} onClick={closeCart} className="shrink-0">
                    <ProductVisual product={product} className="size-24 rounded-2xl" sizes="96px" />
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <div>
                        <Link
                          href={`/products/${product.slug}`}
                          onClick={closeCart}
                          className="leading-tight hover:underline"
                        >
                          {product.name}
                        </Link>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-stone">
                          {option ? (
                            <>
                              {option.swatch && <span className="size-3 rounded-full ring-1 ring-black/10" style={{ background: option.swatch }} />}
                              {option.name}
                            </>
                          ) : (
                            [product.subtitle, product.size].filter(Boolean).join(" · ")
                          )}
                        </p>
                      </div>
                      <p className="text-sm">{formatPrice(price * qty)}</p>
                    </div>
                    <div className="mt-auto flex items-center justify-between">
                      <div className="flex items-center rounded-full ring-1 ring-black/10">
                        <button
                          onClick={() => setQty(key, qty - 1)}
                          className="grid size-8 place-items-center rounded-full hover:bg-cream"
                          aria-label={`Decrease ${product.name}`}
                        >
                          <Minus width={14} height={14} />
                        </button>
                        <span className="w-6 text-center text-sm tabular-nums">{qty}</span>
                        <button
                          onClick={() => setQty(key, qty + 1)}
                          className="grid size-8 place-items-center rounded-full hover:bg-cream"
                          aria-label={`Increase ${product.name}`}
                        >
                          <Plus width={14} height={14} />
                        </button>
                      </div>
                      <button
                        onClick={() => remove(key)}
                        className="text-xs text-stone underline-offset-4 hover:text-ink hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <footer className="border-t border-black/5 p-6">
            <div className="flex items-baseline justify-between">
              <span className="text-stone">Subtotal</span>
              <span className="text-2xl tracking-tight">{formatPrice(subtotal)}</span>
            </div>
            <p className="mt-1 text-xs text-stone">Taxes and delivery calculated at checkout.</p>
            <button className="mt-5 flex w-full items-center justify-between rounded-full bg-ink py-2 pr-2 pl-6 text-white transition hover:bg-moss">
              Checkout
              <span className="grid size-10 place-items-center rounded-full bg-white text-ink">
                <ArrowRight />
              </span>
            </button>
          </footer>
        )}
      </aside>
    </div>
  );
}
