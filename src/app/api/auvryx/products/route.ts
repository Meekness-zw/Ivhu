import { db } from "@/lib/supabase";
import { handle, json, money, page, paging, searchTerm, stockLevel, taxonomyNames, withVariantsFallback, LOW_STOCK } from "@/lib/auvryx-api";

const STOCK = ["in_stock", "low", "out", "not_counted"] as const;
const STATUS = ["live", "hidden"] as const;

type Row = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  category: string | null;
  size: string;
  price: number | string;
  compare_at: number | string | null;
  published: boolean;
  in_stock: boolean;
  stock?: number | null;
  best_seller: boolean;
  is_new: boolean;
  variant_type?: string;
  created_at: string;
  product_variants?: { name: string; stock: number | null }[];
};

/**
 * GET /api/auvryx/products
 * ?search= (name or subtitle) &brand=<brand slug> &type=<product type slug>
 * &stock=in_stock|low|out|not_counted &status=live|hidden &best_seller=true &new=true
 * &limit= (default 20, max 50) &offset=   Newest first.
 */
export async function GET(request: Request) {
  return handle(request, async (url) => {
    const p = paging(url);
    const search = searchTerm(url);
    const brand = url.searchParams.get("brand");
    const type = url.searchParams.get("type");
    const stock = url.searchParams.get("stock");
    const status = url.searchParams.get("status");
    if (stock && !STOCK.includes(stock as (typeof STOCK)[number])) return json({ error: `stock must be one of: ${STOCK.join(", ")}` }, 400);
    if (status && !STATUS.includes(status as (typeof STATUS)[number])) return json({ error: `status must be one of: ${STATUS.join(", ")}` }, 400);

    const res = await withVariantsFallback<Row[]>(
      (select) => {
        let q = db().from("products").select(select, { count: "exact" });
        if (search) q = q.or(`name.ilike.%${search}%,subtitle.ilike.%${search}%`);
        if (brand) q = q.eq("brand", brand);
        if (type) q = q.eq("category", type);
        if (status) q = q.eq("published", status === "live");
        if (url.searchParams.get("best_seller") === "true") q = q.eq("best_seller", true);
        if (url.searchParams.get("new") === "true") q = q.eq("is_new", true);
        if (stock === "out") q = q.or("in_stock.eq.false,stock.eq.0");
        if (stock === "low") q = q.gt("stock", 0).lte("stock", LOW_STOCK);
        if (stock === "not_counted") q = q.is("stock", null).eq("in_stock", true);
        if (stock === "in_stock") q = q.eq("in_stock", true);
        return q.order("created_at", { ascending: false }).range(p.offset, p.offset + p.limit - 1);
      },
      "id, slug, name, brand, category, size, price, compare_at, published, in_stock, stock, best_seller, is_new, variant_type, created_at",
      "name, stock",
    );
    const names = await taxonomyNames();

    // Compact: empty fields are left out so 50 products stay under ~20 KB. Full details: products/{id}.
    const items = (res.data ?? []).map((r) => compact({
      id: r.id,
      name: r.name,
      brand: r.brand ? (names.brands.get(r.brand) ?? r.brand) : null,
      brandSlug: r.brand,
      productType: r.category ? (names.types.get(r.category) ?? r.category) : null,
      productTypeSlug: r.category,
      size: r.size || null,
      price: money(r.price),
      originalPrice: money(r.compare_at),
      status: r.published ? "live" : "hidden",
      shownInStore: r.published && r.in_stock,
      stock: r.stock ?? null,
      stockLevel: stockLevel(r.stock, r.in_stock),
      bestSeller: r.best_seller || null,
      isNew: r.is_new || null,
      options: r.product_variants?.length
        ? { type: r.variant_type || "Option", count: r.product_variants.length, names: r.product_variants.map((v) => v.name).slice(0, 12) }
        : null,
      added: r.created_at.slice(0, 10),
    }));

    return json(page(items, res.count ?? null, p, { search, brand, type, stock, status }));
  });
}

/** Drops null fields. */
function compact<T extends Record<string, unknown>>(o: T) {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined)) as Partial<T>;
}
