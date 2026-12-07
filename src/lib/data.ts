import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db, isSupabaseConfigured } from "./supabase";
import { defaultContent, seedBrands, seedCategories, seedProducts } from "./products";
import type { Brand, Catalog, Category, Product, SiteContent } from "./types";

export const CATALOG_TAG = "catalog";
export const CONTENT_TAG = "content";

/* ---------- row mapping ---------- */

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  /** Missing until supabase/migrations/002_brands.sql has been run. */
  brand?: string | null;
  category: string | null;
  size: string;
  price: number | string;
  compare_at: number | string | null;
  best_seller: boolean;
  is_new: boolean;
  published: boolean;
  in_stock: boolean;
  description: string;
  key_ingredients: string[];
  how_to_use: string;
  image_url: string | null;
  visual: Product["visual"];
  position: number;
};

/** Brands and product types share the same columns. */
type CategoryRow = {
  slug: string;
  name: string;
  blurb: string;
  image_url: string | null;
  position: number;
};

export function rowToProduct(r: ProductRow): Product {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    subtitle: r.subtitle,
    brand: r.brand ?? "",
    category: r.category ?? "",
    size: r.size,
    price: Number(r.price),
    compareAt: r.compare_at === null ? null : Number(r.compare_at),
    bestSeller: r.best_seller,
    isNew: r.is_new,
    published: r.published,
    inStock: r.in_stock,
    description: r.description,
    keyIngredients: r.key_ingredients ?? [],
    howToUse: r.how_to_use,
    image: r.image_url,
    visual: r.visual,
    position: r.position,
  };
}

export function productToRow(p: Omit<Product, "id">) {
  return {
    slug: p.slug,
    name: p.name,
    subtitle: p.subtitle,
    brand: p.brand || null,
    category: p.category || null,
    size: p.size,
    price: p.price,
    compare_at: p.compareAt ?? null,
    best_seller: !!p.bestSeller,
    is_new: !!p.isNew,
    published: p.published,
    in_stock: p.inStock,
    description: p.description,
    key_ingredients: p.keyIngredients,
    how_to_use: p.howToUse,
    image_url: p.image ?? null,
    visual: p.visual,
    position: p.position,
  };
}

function rowToCategory(r: CategoryRow): Category {
  return { slug: r.slug, name: r.name, blurb: r.blurb, image: r.image_url, position: r.position };
}

function rowToBrand(r: CategoryRow): Brand {
  return { slug: r.slug, name: r.name, blurb: r.blurb, image: r.image_url, position: r.position };
}

/** True when Supabase reports that a table doesn't exist yet. */
export function isMissingTable(error: { code?: string; message?: string } | null) {
  return !!error && (error.code === "42P01" || error.code === "PGRST205" || /could not find the table/i.test(error.message ?? ""));
}

/* ---------- uncached reads (admin) ---------- */

export async function fetchAllProducts(): Promise<Product[]> {
  const { data, error } = await db()
    .from("products")
    .select("*")
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(`Could not load products: ${error.message}`);
  return (data as ProductRow[]).map(rowToProduct);
}

export async function fetchProductById(id: string): Promise<Product | null> {
  const { data, error } = await db().from("products").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load product: ${error.message}`);
  return data ? rowToProduct(data as ProductRow) : null;
}

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await db().from("categories").select("*").order("position", { ascending: true });
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  return (data as CategoryRow[]).map(rowToCategory);
}

/** All brands, or null if the brands table hasn't been created yet (run the 002 migration). */
export async function fetchBrands(): Promise<Brand[] | null> {
  const { data, error } = await db().from("brands").select("*").order("position", { ascending: true });
  if (isMissingTable(error)) return null;
  if (error) throw new Error(`Could not load brands: ${error.message}`);
  return (data as CategoryRow[]).map(rowToBrand);
}

export async function fetchContent(): Promise<SiteContent> {
  const { data, error } = await db().from("site_content").select("value").eq("key", "site").maybeSingle();
  if (error) throw new Error(`Could not load site content: ${error.message}`);
  const value = (data?.value ?? {}) as Partial<SiteContent>;
  return {
    hero: { ...defaultContent.hero, ...value.hero },
    freeShippingThreshold: value.freeShippingThreshold ?? defaultContent.freeShippingThreshold,
  };
}

/* ---------- cached reads (storefront) ---------- */

/** Published products, product types and brands for the storefront. Refreshed instantly when the admin saves. */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");

  if (!isSupabaseConfigured()) {
    return { products: withBrandNames(seedProducts, seedBrands), categories: seedCategories, brands: seedBrands };
  }
  const [all, categories, brands] = await Promise.all([fetchAllProducts(), fetchCategories(), fetchBrands()]);
  const products = withBrandNames(all.filter((p) => p.published), brands ?? []);
  return { products, categories, brands: brands ?? [] };
}

function withBrandNames(products: Product[], brands: Brand[]) {
  const names = new Map(brands.map((b) => [b.slug, b.name]));
  return products.map((p) => ({ ...p, brandName: names.get(p.brand) }));
}

export async function getContent(): Promise<SiteContent> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("days");

  if (!isSupabaseConfigured()) return defaultContent;
  return fetchContent();
}
