import { db } from "@/lib/supabase";
import { CHANNELS, PAYMENTS } from "@/lib/sales";
import { handle, isDate, json, money, monthBounds, page, paging, searchTerm, trim, UUID } from "@/lib/auvryx-api";

type ItemRow = { product_id: string | null; product_name: string; variant_name?: string; brand_name: string; unit_price: number | string; quantity: number };
type SaleRow = { id: string; sold_on: string; channel: string; customer: string; payment: string; notes: string; total: number | string; created_at: string; items: ItemRow[] };

/**
 * GET /api/auvryx/sales   Sales recorded by the admin (made off the website). Newest first.
 * ?search= (customer or notes) &month=YYYY-MM &from=YYYY-MM-DD &to=YYYY-MM-DD
 * &channel=<sold through> &payment=<payment method> &product=<product id>
 * &limit= (default 20, max 50) &offset=
 */
export async function GET(request: Request) {
  return handle(request, async (url) => {
    const p = paging(url);
    const search = searchTerm(url);
    const month = url.searchParams.get("month");
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const channel = url.searchParams.get("channel");
    const payment = url.searchParams.get("payment");
    const product = url.searchParams.get("product");

    const bounds = month ? monthBounds(month) : null;
    if (month && !bounds) return json({ error: "month must look like 2026-12" }, 400);
    if (from && !isDate(from)) return json({ error: "from must look like 2026-12-01" }, 400);
    if (to && !isDate(to)) return json({ error: "to must look like 2026-12-31" }, 400);
    if (channel && !CHANNELS.includes(channel)) return json({ error: `channel must be one of: ${CHANNELS.join(", ")}` }, 400);
    if (payment && !PAYMENTS.includes(payment)) return json({ error: `payment must be one of: ${PAYMENTS.join(", ")}` }, 400);
    if (product && !UUID.test(product)) return json({ error: "product must be a product id" }, 400);

    // "match" is a second, filtered copy of the items, used only to find sales containing a product.
    let q = db()
      .from("sales")
      .select(`id, sold_on, channel, customer, payment, notes, total, created_at, items:sale_items(*)${product ? ", match:sale_items!inner(product_id)" : ""}`, { count: "exact" });
    if (search) q = q.or(`customer.ilike.%${search}%,notes.ilike.%${search}%`);
    if (bounds) q = q.gte("sold_on", bounds.start).lt("sold_on", bounds.end);
    if (from) q = q.gte("sold_on", from);
    if (to) q = q.lte("sold_on", to);
    if (channel) q = q.eq("channel", channel);
    if (payment) q = q.eq("payment", payment);
    if (product) q = q.eq("match.product_id", product);
    const { data, error, count } = await q
      .order("sold_on", { ascending: false })
      .order("created_at", { ascending: false })
      .range(p.offset, p.offset + p.limit - 1);
    if (error) throw new Error(error.message);

    const items = (data as unknown as SaleRow[]).map((s) => ({
      id: s.id,
      reference: s.id.slice(0, 8).toUpperCase(),
      date: s.sold_on,
      customer: trim(s.customer, 80) || null,
      soldThrough: s.channel || null,
      payment: s.payment || null,
      total: money(s.total),
      units: s.items.reduce((n, i) => n + i.quantity, 0),
      products: s.items.slice(0, 10).map((i) => ({
        productId: i.product_id,
        name: i.product_name,
        option: i.variant_name || null,
        quantity: i.quantity,
        priceEach: money(i.unit_price),
      })),
      moreProducts: Math.max(0, s.items.length - 10),
      notes: trim(s.notes, 120) || null,
    }));

    return json({
      ...page(items, count ?? null, p, { search, month, from, to, channel, payment, product }),
      totalOfReturnedSales: money(items.reduce((n, s) => n + (s.total ?? 0), 0)),
    });
  });
}
