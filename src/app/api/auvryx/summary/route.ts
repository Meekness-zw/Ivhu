import { db } from "@/lib/supabase";
import { dates, handle, json, money, LOW_STOCK } from "@/lib/auvryx-api";

type SaleRow = { id: string; sold_on: string; total: number | string; customer: string; items: { product_id: string | null; product_name: string; quantity: number; unit_price: number | string }[] };

/**
 * GET /api/auvryx/summary: headline numbers. Sales are the ones the admin records (made off the website;
 * the website doesn't take online orders yet). Dates are UTC.
 */
export async function GET(request: Request) {
  return handle(request, async () => {
    const { today, monthStart, nextMonthStart } = dates();
    const last = new Date(`${monthStart}T00:00:00Z`);
    last.setUTCMonth(last.getUTCMonth() - 1);
    const lastMonthStart = last.toISOString().slice(0, 10);

    const [products, brands, types, sales] = await Promise.all([
      db().from("products").select("id, published, in_stock, stock, best_seller, is_new"),
      db().from("brands").select("slug", { count: "exact", head: false }),
      db().from("categories").select("slug", { count: "exact", head: false }),
      db()
        .from("sales")
        .select("id, sold_on, total, customer, items:sale_items(product_id, product_name, quantity, unit_price)")
        .gte("sold_on", lastMonthStart)
        .lt("sold_on", nextMonthStart)
        .order("sold_on", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);
    if (products.error) throw new Error(products.error.message);
    const all = products.data as { published: boolean; in_stock: boolean; stock: number | null; best_seller: boolean; is_new: boolean }[];

    const period = (rows: SaleRow[]) => ({
      sales: rows.length,
      revenue: money(rows.reduce((n, s) => n + Number(s.total), 0)),
      unitsSold: rows.reduce((n, s) => n + s.items.reduce((m, i) => m + i.quantity, 0), 0),
    });

    let salesSummary: Record<string, unknown> | null = null;
    if (!sales.error) {
      const rows = sales.data as unknown as SaleRow[];
      const thisMonth = rows.filter((s) => s.sold_on >= monthStart);
      const top = new Map<string, { productId: string | null; name: string; unitsSold: number; revenue: number }>();
      for (const s of thisMonth)
        for (const i of s.items) {
          const key = i.product_id ?? i.product_name;
          const t = top.get(key) ?? { productId: i.product_id, name: i.product_name, unitsSold: 0, revenue: 0 };
          t.unitsSold += i.quantity;
          t.revenue += Number(i.unit_price) * i.quantity;
          top.set(key, t);
        }
      salesSummary = {
        today: period(rows.filter((s) => s.sold_on === today)),
        thisMonth: period(thisMonth),
        lastMonth: period(rows.filter((s) => s.sold_on < monthStart)),
        topProductsThisMonth: [...top.values()]
          .sort((a, b) => b.unitsSold - a.unitsSold)
          .slice(0, 5)
          .map((t) => ({ ...t, revenue: money(t.revenue) })),
        latestSales: rows.slice(0, 5).map((s) => ({ id: s.id, date: s.sold_on, total: money(s.total), customer: s.customer || null })),
      };
    }

    return json({
      dates: { today, monthStart, timezone: "UTC" },
      sales: salesSummary ?? { error: "sales aren't set up in the database yet" },
      products: {
        total: all.length,
        shownInStore: all.filter((p) => p.published && p.in_stock).length,
        hidden: all.filter((p) => !p.published).length,
        outOfStock: all.filter((p) => !p.in_stock || p.stock === 0).length,
        lowStock: all.filter((p) => p.stock != null && p.stock > 0 && p.stock <= LOW_STOCK).length,
        lowStockMeans: `${LOW_STOCK} or fewer left`,
        stockNotCounted: all.filter((p) => p.stock == null && p.in_stock).length,
        unitsOnHand: all.reduce((n, p) => n + (p.stock ?? 0), 0),
        bestSellers: all.filter((p) => p.best_seller).length,
        markedNew: all.filter((p) => p.is_new).length,
      },
      brands: brands.error ? null : (brands.count ?? brands.data?.length ?? 0),
      productTypes: types.error ? null : (types.count ?? types.data?.length ?? 0),
      onlineOrders: "The website doesn't take online orders yet; all sales are recorded by the admin.",
    });
  });
}
