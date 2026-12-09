import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { fetchSaleMonths, fetchSales, monthRange } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";
import { formatPrice } from "@/lib/format";
import { PageHeader } from "@/components/admin/ui";
import { InventoryMigrationNotice, SetupNotice } from "@/components/admin/setup-notice";
import { AdminSkeleton } from "@/components/admin/skeleton";
import { monthLabel, SalesTable, SalesToolbar } from "@/components/admin/sales-list";

export const metadata: Metadata = { title: "Sales" };

export default function SalesPage({ searchParams }: PageProps<"/admin/sales">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Sales searchParams={searchParams} />
    </Suspense>
  );
}

async function Sales({ searchParams }: { searchParams: PageProps<"/admin/sales">["searchParams"] }) {
  await requireAdmin();
  const header = (
    <PageHeader
      title="Sales"
      description="Record sales made off the site. Each sale takes its units out of stock, and you can export any month."
      action={
        <Link href="/admin/sales/new" className="inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm text-white hover:bg-ink-soft">
          + Record a sale
        </Link>
      }
    />
  );
  if (!isSupabaseConfigured()) return (<>{header}<SetupNotice /></>);

  const params = await searchParams;
  const thisMonth = new Date().toISOString().slice(0, 7);
  const requested = typeof params.month === "string" ? params.month : thisMonth;
  // "all" (or anything that isn't a valid month) shows every sale.
  const month = monthRange(requested) ? requested : "";

  const [sales, saleMonths] = await Promise.all([fetchSales(month || undefined), fetchSaleMonths()]);
  if (!sales) return (<>{header}<InventoryMigrationNotice /></>);

  const months = [...new Set([thisMonth, ...saleMonths])].sort().reverse();
  const revenue = sales.reduce((n, s) => n + s.total, 0);
  const units = sales.reduce((n, s) => n + s.items.reduce((m, i) => m + i.quantity, 0), 0);

  const perProduct = new Map<string, number>();
  for (const s of sales) for (const i of s.items) perProduct.set(i.productName, (perProduct.get(i.productName) ?? 0) + i.quantity);
  const top = [...perProduct.entries()].sort((a, b) => b[1] - a[1])[0];

  const stats = [
    { label: "Revenue", value: formatPrice(revenue) },
    { label: "Sales", value: sales.length },
    { label: "Units sold", value: units },
    { label: "Best seller", value: top ? top[0] : "–", small: true, sub: top ? `${top[1]} sold` : undefined },
  ];

  return (
    <>
      {header}
      {params.recorded && (
        <p role="status" className="animate-fade-in rounded-2xl bg-mist px-4 py-3 text-sm text-moss">
          Sale recorded and stock updated.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-[28px] bg-white p-6 ring-1 ring-black/[0.04]">
            <p className="text-sm text-stone">
              {s.label} <span className="text-stone/70">· {month ? monthLabel(month) : "all time"}</span>
            </p>
            <p className={`mt-2 font-serif ${s.small ? "line-clamp-2 text-2xl leading-tight" : "text-5xl"}`}>{s.value}</p>
            {s.sub && <p className="mt-1 text-xs text-stone">{s.sub}</p>}
          </div>
        ))}
      </div>

      <section className="space-y-4 rounded-[28px] bg-white p-3 ring-1 ring-black/[0.04] sm:p-5">
        <SalesToolbar month={month} months={months} />
        <SalesTable sales={sales} />
      </section>
    </>
  );
}
