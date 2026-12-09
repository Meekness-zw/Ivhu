import { isAdmin } from "@/lib/auth";
import { fetchSales, monthRange } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";

/**
 * Download sales as a CSV file (opens in Excel, Numbers or Google Sheets).
 * One row per product sold. ?month=YYYY-MM for one month, ?month=all for everything.
 */
export async function GET(request: Request) {
  if (!(await isAdmin())) return new Response("Please sign in again.", { status: 401 });
  if (!isSupabaseConfigured()) return new Response("Connect the database first.", { status: 400 });

  const requested = new URL(request.url).searchParams.get("month") ?? "all";
  const month = monthRange(requested) ? requested : "";
  const sales = await fetchSales(month || undefined);
  if (!sales) return new Response("Sales aren't set up in the database yet.", { status: 400 });

  const header = ["Date", "Sale ref", "Customer", "Sold through", "Payment", "Brand", "Product", "Option", "Quantity", "Price each", "Line total", "Notes"];
  const rows = sales
    .slice()
    .reverse() // oldest first reads naturally in a spreadsheet
    .flatMap((s) =>
      s.items.map((i) => [
        s.soldOn,
        s.id.slice(0, 8).toUpperCase(),
        s.customer,
        s.channel,
        s.payment,
        i.brandName,
        i.productName,
        i.variantName,
        String(i.quantity),
        i.unitPrice.toFixed(2),
        (i.unitPrice * i.quantity).toFixed(2),
        s.notes,
      ]),
    );
  const total = sales.reduce((n, s) => n + s.total, 0);
  const units = sales.reduce((n, s) => n + s.items.reduce((m, i) => m + i.quantity, 0), 0);
  rows.push([], ["Total", `${sales.length} sales`, "", "", "", "", "", "", String(units), "", total.toFixed(2), ""]);

  // BOM so Excel reads the file as UTF-8.
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const name = `ivhu-sales-${month || "all-time"}.csv`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}

/** Quote a CSV cell, and stop spreadsheet apps treating text as a formula. */
function cell(value: string) {
  let v = value ?? "";
  if (/^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v)) v = `'${v}`;
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}
