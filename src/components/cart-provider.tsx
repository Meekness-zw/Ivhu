"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { Product } from "@/lib/types";

export type CartLine = { slug: string; qty: number };

const STORAGE_KEY = "ivhu-cart";
const EMPTY: CartLine[] = [];

/* ---------- tiny external store backed by localStorage ---------- */
let lines: CartLine[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
    lines = parsed.filter((l) => typeof l.slug === "string" && l.qty > 0);
  } catch {
    lines = EMPTY;
  }
}

function write(next: CartLine[]) {
  lines = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable — keep in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      loaded = false;
      load();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = () => {
  load();
  return lines;
};
const getServerSnapshot = () => EMPTY;

/* ---------- context ---------- */
type CartContextValue = {
  items: (CartLine & { product: Product })[];
  count: number;
  subtotal: number;
  add: (slug: string, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  isOpen: boolean;
  freeShippingThreshold: number;
  openCart: () => void;
  closeCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  children,
  products,
  freeShippingThreshold,
}: {
  children: ReactNode;
  products: Product[];
  freeShippingThreshold: number;
}) {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [isOpen, setIsOpen] = useState(false);

  const add = useCallback((slug: string, qty = 1) => {
    const existing = lines.find((l) => l.slug === slug);
    write(
      existing
        ? lines.map((l) => (l.slug === slug ? { ...l, qty: l.qty + qty } : l))
        : [...lines, { slug, qty }],
    );
    setIsOpen(true);
  }, []);

  const setQty = useCallback((slug: string, qty: number) => {
    write(
      qty <= 0
        ? lines.filter((l) => l.slug !== slug)
        : lines.map((l) => (l.slug === slug ? { ...l, qty } : l)),
    );
  }, []);

  const remove = useCallback((slug: string) => {
    write(lines.filter((l) => l.slug !== slug));
  }, []);

  const value = useMemo<CartContextValue>(() => {
    // Items that were removed, hidden or sold out since they were added are dropped.
    const bySlug = new Map(products.map((p) => [p.slug, p]));
    const items = current.flatMap((l) => {
      const product = bySlug.get(l.slug);
      return product && product.inStock ? [{ ...l, product }] : [];
    });
    return {
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      subtotal: items.reduce((n, i) => n + i.qty * i.product.price, 0),
      add,
      setQty,
      remove,
      isOpen,
      freeShippingThreshold,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
    };
  }, [current, products, freeShippingThreshold, add, setQty, remove, isOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
