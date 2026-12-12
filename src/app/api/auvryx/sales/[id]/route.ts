import { db } from "@/lib/supabase";
import { handle, json, money, trim, UUID } from "@/lib/auvryx-api";

type ItemRow = { id: string; product_id: string | null; product_name: string; variant_name?: string; brand_name: string; unit_price: number | string; quantity: number };

/** GET /api/auvryx/sales/{id}: one recorded sale with every product sold. Accepts the full id or its 8-character reference. */
export async function GET(request: Request, ctx: RouteContext<"/api/auvryx/sales/[id]">) {
  return handle(request, async () => {
    const { id } = await ctx.params;
    let saleId = id;
    if (!UUID.test(id)) {
      // An 8-character reference, as shown in the export: find the sale it belongs to.
      if (!/^[0-9a-f]{8}$/i.test(id)) return json({ error: "not found" }, 404);
      const { data } = await db().from("sales").select("id").order("sold_on", { ascending: false }).limit(5000);
      saleId = (data ?? []).find((s) => s.id.startsWith(id.toLowerCase()))?.id ?? "";
      if (!saleId) return json({ error: "not found" }, 404);
    }
    const { data: s, error } = await db().from("sales").select("*, items:sale_items(*)").eq("id", saleId).maybeSingle();
    if (error) throw new Error(error.message);
    if (!s) return json({ error: "not found" }, 404);
    const items = (s.items as ItemRow[]).slice(0, 100);

    return json({
      id: s.id,
      reference: String(s.id).slice(0, 8).toUpperCase(),
      date: s.sold_on,
      customer: trim(s.customer, 120) || null,
      soldThrough: s.channel || null,
      payment: s.payment || null,
      notes: trim(s.notes, 500) || null,
      total: money(s.total),
      units: items.reduce((n, i) => n + i.quantity, 0),
      products: items.map((i) => ({
        productId: i.product_id,
        name: i.product_name,
        brand: i.brand_name || null,
        option: i.variant_name || null,
        quantity: i.quantity,
        priceEach: money(i.unit_price),
        lineTotal: money(Number(i.unit_price) * i.quantity),
      })),
      recordedAt: s.created_at,
    });
  });
}
