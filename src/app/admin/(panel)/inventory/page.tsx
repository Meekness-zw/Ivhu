import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { fetchAllProducts, fetchBrands, hasInventory } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";
import { LOW_STOCK } from "@/lib/format";
import { PageHeader } from "@/components/admin/ui";
import { InventoryMigrationNotice, SetupNotice } from "@/components/admin/setup-notice";
import { AdminSkeleton } from "@/components/admin/skeleton";
import { InventoryTable } from "@/components/admin/inventory-table";

export const metadata: Metadata = { title: "Inventory" };

export default function InventoryPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Inventory />
    </Suspense>
  );
}

async function Inventory() {
  await requireAdmin();
  const header = (
    <PageHeader
      title="Inventory"
      description="How many of each product and option you have. Recording a sale takes units off; at 0 an item is hidden from the store."
      action={
        <Link href="/admin/sales/new" className="inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm text-white hover:bg-ink-soft">
          + Record a sale
        </Link>
      }
    />
  );
  if (!isSupabaseConfigured()) return (<>{header}<SetupNotice /></>);

  const [products, brands, inventory] = await Promise.all([fetchAllProducts(), fetchBrands(), hasInventory()]);
  if (!inventory) return (<>{header}<InventoryMigrationNotice /></>);

  const names = new Map((brands ?? []).map((b) => [b.slug, b.name]));
  const list = products
    .map((p) => ({ ...p, brandName: names.get(p.brand) }))
    .sort((a, b) => `${a.brandName ?? "~"} ${a.name}`.localeCompare(`${b.brandName ?? "~"} ${b.name}`));

  // Each option counts as its own stock item.
  const items = list.flatMap((p) => (p.variants?.length ? p.variants.map((v) => v.stock) : [p.inStock || p.stock != null ? p.stock : 0]));
  const units = items.reduce<number>((n, s) => n + (s ?? 0), 0);
  const stats = [
    { label: "Units on hand", value: units },
    { label: "Out of stock", value: items.filter((s) => s === 0).length },
    { label: `Running low (${LOW_STOCK} or fewer)`, value: items.filter((s) => s != null && s > 0 && s <= LOW_STOCK).length },
    { label: "Not counted yet", value: items.filter((s) => s == null).length },
  ];

  return (
    <>
      {header}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-[28px] bg-white p-6 ring-1 ring-black/[0.04]">
            <p className="text-sm text-stone">{s.label}</p>
            <p className="mt-2 font-serif text-5xl tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>
      <InventoryTable products={list} />
    </>
  );
}
