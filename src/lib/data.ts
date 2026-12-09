import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db, isSupabaseConfigured } from "./supabase";
import { defaultContent, seedBrands, seedCategories, seedProducts } from "./products";
import type { Brand, Catalog, Category, Product, Sale, SiteContent, Variant } from "./types";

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
  /** Missing until supabase/migrations/003_inventory_sales.sql has been run. */
  stock?: number | null;
  /** Missing until supabase/migrations/004_variants.sql has been run. */
  variant_type?: string;
  product_variants?: VariantRow[];
  description: string;
  key_ingredients: string[];
  how_to_use: string;
  image_url: string | null;
  /** Missing until supabase/migrations/005_product_gallery.sql has been run. */
  images?: string[] | null;
  visual: Product["visual"];
  position: number;
};

type VariantRow = {
  id: string;
  name: string;
  swatch: string | null;
  price: number | string | null;
  stock: number | null;
  position: number;
};

function rowToVariant(r: VariantRow): Variant {
  return { id: r.id, name: r.name, swatch: r.swatch, price: r.price === null ? null : Number(r.price), stock: r.stock, position: r.position };
}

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
    stock: r.stock,
    variantType: r.variant_type ?? "",
    variants: (r.product_variants ?? []).map(rowToVariant).sort((a, b) => a.position - b.position),
    description: r.description,
    keyIngredients: r.key_ingredients ?? [],
    howToUse: r.how_to_use,
    image: r.image_url,
    images: r.images ?? [],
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

/** True when Supabase can't find the variants table yet (run the 004 migration). */
function isMissingVariants(error: { code?: string; message?: string } | null) {
  return !!error && (error.code === "PGRST200" || isMissingTable(error) || /product_variants/.test(error.message ?? ""));
}

export async function fetchAllProducts(): Promise<Product[]> {
  const query = (select: string) =>
    db().from("products").select(select).order("position", { ascending: true }).order("created_at", { ascending: true });
  let { data, error } = await query("*, product_variants(*)");
  if (isMissingVariants(error)) ({ data, error } = await query("*"));
  if (error) throw new Error(`Could not load products: ${error.message}`);
  return (data as unknown as ProductRow[]).map(rowToProduct);
}

export async function fetchProductById(id: string): Promise<Product | null> {
  const query = (select: string) => db().from("products").select(select).eq("id", id).maybeSingle();
  let { data, error } = await query("*, product_variants(*)");
  if (isMissingVariants(error)) ({ data, error } = await query("*"));
  if (error) throw new Error(`Could not load product: ${error.message}`);
  return data ? rowToProduct(data as unknown as ProductRow) : null;
}

/** True when the photo gallery update (migration 005) has been run. */
export async function hasGallery(): Promise<boolean> {
  const { error } = await db().from("products").select("images").limit(1);
  if (error && (error.code === "42703" || /images/.test(error.message))) return false;
  if (error) throw new Error(`Could not check product photos: ${error.message}`);
  return true;
}

/** True when the variants update (migration 004) has been run. */
export async function hasVariants(): Promise<boolean> {
  const { error } = await db().from("product_variants").select("id").limit(1);
  if (isMissingTable(error)) return false;
  if (error) throw new Error(`Could not check variants: ${error.message}`);
  return true;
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

/** True when the inventory and sales update (migration 003) has been run. */
export async function hasInventory(): Promise<boolean> {
  // A normal (not HEAD) request, so a missing table comes back as a readable error.
  const { error } = await db().from("sales").select("id").limit(1);
  if (isMissingTable(error)) return false;
  if (error) throw new Error(`Could not check sales: ${error.message}`);
  return true;
}

type SaleRow = {
  id: string;
  sold_on: string;
  channel: string;
  customer: string;
  payment: string;
  notes: string;
  total: number | string;
  sale_items: {
    product_id: string | null;
    product_name: string;
    variant_name?: string;
    brand_name: string;
    unit_price: number | string;
    quantity: number;
  }[];
};

/**
 * Recorded sales, newest first. Pass a month as "YYYY-MM" to limit to that month.
 * Returns null if the sales tables haven't been created yet (run the 003 migration).
 */
export async function fetchSales(month?: string): Promise<Sale[] | null> {
  let query = db()
    .from("sales")
    .select("*, sale_items(*)")
    .order("sold_on", { ascending: false })
    .order("created_at", { ascending: false });
  const range = month ? monthRange(month) : null;
  if (range) query = query.gte("sold_on", range.start).lt("sold_on", range.end);
  const { data, error } = await query;
  if (isMissingTable(error)) return null;
  if (error) throw new Error(`Could not load sales: ${error.message}`);
  return (data as SaleRow[]).map((r) => ({
    id: r.id,
    soldOn: r.sold_on,
    channel: r.channel,
    customer: r.customer,
    payment: r.payment,
    notes: r.notes,
    total: Number(r.total),
    items: r.sale_items.map((i) => ({
      productId: i.product_id,
      productName: i.product_name,
      variantName: i.variant_name ?? "",
      brandName: i.brand_name,
      unitPrice: Number(i.unit_price),
      quantity: i.quantity,
    })),
  }));
}

/** The months that have sales, newest first, as "YYYY-MM". */
export async function fetchSaleMonths(): Promise<string[]> {
  const { data, error } = await db().from("sales").select("sold_on").order("sold_on", { ascending: false });
  if (error) return [];
  return [...new Set((data as { sold_on: string }[]).map((r) => r.sold_on.slice(0, 7)))];
}

/** First day of the month and first day of the next, for a "YYYY-MM" string. */
export function monthRange(month: string) {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  if (mo < 1 || mo > 12) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  const next = mo === 12 ? `${y + 1}-01-01` : `${y}-${pad(mo + 1)}-01`;
  return { start: `${y}-${pad(mo)}-01`, end: next };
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
  // Out-of-stock products are hidden from the store until they're restocked.
  const products = withBrandNames(all.filter((p) => p.published && p.inStock), brands ?? []).map((p) => ({
    ...p,
    // Sold-out options are hidden too.
    variants: (p.variants ?? []).filter((v) => v.stock == null || v.stock > 0),
  }));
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
