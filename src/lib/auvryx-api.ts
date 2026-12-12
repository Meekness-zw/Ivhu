import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { isSupabaseConfigured } from "./supabase";

/*
 * Shared pieces of the read-only Auvryx API (src/app/api/auvryx/*).
 * Server to server: every request needs "Authorization: Bearer <AUVRYX_API_KEY>".
 */

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: HEADERS });
}

/** Constant-time key check. With AUVRYX_API_KEY unset, every request is refused. */
export function authorized(request: Request) {
  const expected = process.env.AUVRYX_API_KEY;
  if (!expected || expected.length < 32) return false;
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return false;
  // Hash both sides so the comparison takes the same time whatever the lengths.
  const a = createHash("sha256").update(match[1]).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/**
 * Runs an endpoint: checks the key, then returns its JSON, or a JSON error.
 * Never redirects.
 */
export async function handle(request: Request, fn: (url: URL) => Promise<Response>) {
  if (!authorized(request)) return json({ error: "unauthorized" }, 401);
  if (!isSupabaseConfigured()) return json({ error: "database not configured" }, 503);
  try {
    return await fn(new URL(request.url));
  } catch (e) {
    const message = e instanceof Error ? e.message : "unknown error";
    if (/could not find the table|does not exist|schema cache/i.test(message)) {
      return json({ error: "this data isn't set up in the database yet", detail: message.slice(0, 200) }, 503);
    }
    console.error("auvryx api:", e);
    return json({ error: "server error" }, 500);
  }
}

/** ?limit= (default 20, max 50) and ?offset= */
export function paging(url: URL) {
  const limit = Math.min(50, Math.max(1, Math.floor(Number(url.searchParams.get("limit")) || 20)));
  const offset = Math.max(0, Math.floor(Number(url.searchParams.get("offset")) || 0));
  return { limit, offset };
}

/** List wrapper with paging details so the caller knows whether to ask for more. */
export function page<T>(items: T[], total: number | null, { limit, offset }: { limit: number; offset: number }, filters: Record<string, unknown>) {
  const count = total ?? items.length;
  return {
    filters: Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== null && v !== "")),
    total: count,
    limit,
    offset,
    returned: items.length,
    nextOffset: offset + items.length < count ? offset + items.length : null,
    items,
  };
}

/** Search text safe to put inside a PostgREST ilike filter (no commas, brackets or wildcards). */
export function searchTerm(url: URL) {
  const raw = (url.searchParams.get("search") ?? "").trim().slice(0, 80);
  const clean = raw.replace(/[%_*,()\\"'.:]/g, " ").replace(/\s+/g, " ").trim();
  return clean || null;
}

/** Shorten long text so responses stay small. */
export function trim(text: string | null | undefined, max = 300) {
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

export const money = (v: number | string | null | undefined) => (v === null || v === undefined ? null : Math.round(Number(v) * 100) / 100);

/** Today and the first day of this month and next, as YYYY-MM-DD (UTC). */
export function dates() {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return {
    today,
    monthStart: iso(new Date(Date.UTC(y, m, 1))),
    nextMonthStart: iso(new Date(Date.UTC(y, m + 1, 1))),
  };
}

/** "YYYY-MM" → first day of that month and the next, or null. */
export function monthBounds(month: string | null) {
  const m = /^(\d{4})-(\d{2})$/.exec(month ?? "");
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  if (mo < 1 || mo > 12) return null;
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { start: iso(new Date(Date.UTC(y, mo - 1, 1))), end: iso(new Date(Date.UTC(y, mo, 1))) };
}

export const isDate = (v: string | null): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const LOW_STOCK = 3;

/** Stock level label for a product or option. */
export function stockLevel(stock: number | null | undefined, inStock = true) {
  if (stock === null || stock === undefined) return inStock ? "not_counted" : "out";
  if (stock === 0) return "out";
  return stock <= LOW_STOCK ? "low" : "in_stock";
}

/** Brand and product type names by slug, for readable responses. */
export async function taxonomyNames() {
  const { db } = await import("./supabase");
  const [brands, types] = await Promise.all([
    db().from("brands").select("slug, name"),
    db().from("categories").select("slug, name"),
  ]);
  if (types.error) throw new Error(types.error.message);
  const map = (rows: { slug: string; name: string }[] | null) => new Map((rows ?? []).map((r) => [r.slug, r.name]));
  return { brands: map(brands.error ? [] : brands.data), types: map(types.data) };
}

/** Runs a products query with options included, or without them if the options table doesn't exist yet. */
type Result = { data: unknown; error: { code?: string; message: string } | null; count?: number | null };

export async function withVariantsFallback<T>(run: (select: string) => PromiseLike<Result>, base: string, variants: string) {
  let res = await run(`${base}, product_variants(${variants})`);
  if (res.error && (res.error.code === "PGRST200" || /product_variants/.test(res.error.message))) res = await run(base);
  if (res.error) throw new Error(res.error.message);
  return { data: res.data as T | null, count: res.count ?? null };
}

type TaxonRow = { slug: string; name: string; blurb: string; created_at: string };
type ProductBrief = { id: string; name: string; brand: string | null; category: string | null; price: number | string; published: boolean; in_stock: boolean; stock?: number | null };

/** Brands and product types work the same way: list and detail endpoints built from one recipe. */
export function taxonomyEndpoints(table: "brands" | "categories", column: "brand" | "category") {
  async function productsFor(slug?: string) {
    const { db } = await import("./supabase");
    let q = db().from("products").select("id, name, brand, category, price, published, in_stock, stock").order("name");
    if (slug) q = q.eq(column, slug);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data as ProductBrief[];
  }
  const counts = (list: ProductBrief[]) => ({
    products: list.length,
    live: list.filter((p) => p.published && p.in_stock).length,
    hidden: list.filter((p) => !p.published).length,
    outOfStock: list.filter((p) => !p.in_stock || p.stock === 0).length,
    lowStock: list.filter((p) => p.stock != null && p.stock > 0 && p.stock <= LOW_STOCK).length,
    unitsOnHand: list.reduce((n, p) => n + (p.stock ?? 0), 0),
  });

  async function list(request: Request) {
    return handle(request, async (url) => {
      const { db } = await import("./supabase");
      const p = paging(url);
      const search = searchTerm(url);
      let q = db().from(table).select("slug, name, blurb, created_at", { count: "exact" });
      if (search) q = q.ilike("name", `%${search}%`);
      const { data, error, count } = await q.order("created_at", { ascending: false }).order("name").range(p.offset, p.offset + p.limit - 1);
      if (error) throw new Error(error.message);
      const products = await productsFor();
      const items = (data as TaxonRow[]).map((t) => ({
        id: t.slug,
        name: t.name,
        about: trim(t.blurb, 160) || null,
        ...counts(products.filter((x) => x[column] === t.slug)),
        addedAt: t.created_at,
      }));
      return json(page(items, count ?? null, p, { search }));
    });
  }

  async function detail(request: Request, slug: string) {
    return handle(request, async () => {
      const { db } = await import("./supabase");
      const { data: t, error } = await db().from(table).select("slug, name, blurb, created_at").eq("slug", slug).maybeSingle();
      if (error) throw new Error(error.message);
      if (!t) return json({ error: "not found" }, 404);
      const products = await productsFor(slug);
      return json({
        id: t.slug,
        name: t.name,
        about: trim(t.blurb, 300) || null,
        ...counts(products),
        productList: products.slice(0, 50).map((x) => ({
          id: x.id,
          name: x.name,
          price: money(x.price),
          status: x.published ? "live" : "hidden",
          stock: x.stock ?? null,
          stockLevel: stockLevel(x.stock, x.in_stock),
        })),
        moreProducts: Math.max(0, products.length - 50),
        addedAt: t.created_at,
      });
    });
  }

  return { list, detail };
}
