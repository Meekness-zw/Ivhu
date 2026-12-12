import { db } from "@/lib/supabase";
import { handle, json, money, stockLevel, taxonomyNames, trim, withVariantsFallback, UUID } from "@/lib/auvryx-api";

type Row = Record<string, unknown> & {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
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
  description: string;
  key_ingredients: string[];
  how_to_use: string;
  image_url: string | null;
  images?: string[];
  variant_type?: string;
  created_at: string;
  updated_at: string;
  product_variants?: { id: string; name: string; swatch: string | null; price: number | string | null; stock: number | null; position: number }[];
};

/** GET /api/auvryx/products/{id}: one product with its options, stock and recent sales. Also accepts the product's URL slug. */
export async function GET(request: Request, ctx: RouteContext<"/api/auvryx/products/[id]">) {
  return handle(request, async () => {
    const { id } = await ctx.params;
    const res = await withVariantsFallback<Row | null>(
      (select) => db().from("products").select(select).eq(UUID.test(id) ? "id" : "slug", id).maybeSingle(),
      "*",
      "id, name, swatch, price, stock, position",
    );
    const r = res.data;
    if (!r) return json({ error: "not found" }, 404);
    const names = await taxonomyNames();

    // Recent sales of this product (if sales are set up).
    const sold = await db()
      .from("sale_items")
      .select("quantity, unit_price, variant_name, sales!inner(id, sold_on, channel, customer)")
      .eq("product_id", r.id)
      .order("sold_on", { ascending: false, referencedTable: "sales" })
      .limit(10);
    type SaleRef = { id: string; sold_on: string; channel: string; customer: string };
    const recentSales = sold.error
      ? null
      : (sold.data as unknown as { quantity: number; unit_price: number | string; variant_name?: string; sales: SaleRef | SaleRef[] }[])
          .map((i) => {
            const s = Array.isArray(i.sales) ? i.sales[0] : i.sales;
            return { saleId: s.id, date: s.sold_on, option: i.variant_name || null, quantity: i.quantity, priceEach: money(i.unit_price), channel: s.channel, customer: trim(s.customer, 60) || null };
          })
          .sort((a, b) => b.date.localeCompare(a.date));

    const options = (r.product_variants ?? [])
      .sort((a, b) => a.position - b.position)
      .map((v) => ({ id: v.id, name: v.name, colour: v.swatch, price: money(v.price) ?? money(r.price), stock: v.stock, stockLevel: stockLevel(v.stock) }));

    return json({
      id: r.id,
      name: r.name,
      subtitle: r.subtitle || null,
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
      bestSeller: r.best_seller,
      isNew: r.is_new,
      optionType: options.length ? r.variant_type || "Option" : null,
      options,
      description: trim(r.description, 1200),
      keyIngredients: (r.key_ingredients ?? []).slice(0, 20),
      howToUse: trim(r.how_to_use, 600),
      photoCount: (r.image_url ? 1 : 0) + (r.images?.length ?? 0),
      mainPhoto: r.image_url,
      url: `/products/${r.slug}`,
      recentSales,
      addedAt: r.created_at,
      updatedAt: r.updated_at,
    });
  });
}
