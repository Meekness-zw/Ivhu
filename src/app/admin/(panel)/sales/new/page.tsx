import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { fetchAllProducts, fetchBrands, hasInventory } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";
import { PageHeader } from "@/components/admin/ui";
import { InventoryMigrationNotice, SetupNotice } from "@/components/admin/setup-notice";
import { AdminSkeleton } from "@/components/admin/skeleton";
import { SaleForm } from "@/components/admin/sale-form";

export const metadata: Metadata = { title: "Record a sale" };

export default function NewSalePage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <NewSale />
    </Suspense>
  );
}

async function NewSale() {
  await requireAdmin();
  const header = (
    <PageHeader
      title="Record a sale"
      description="For sales made in person, on WhatsApp, Instagram or anywhere off the site."
      action={
        <Link href="/admin/sales" className="text-sm text-stone hover:text-ink">
          ← All sales
        </Link>
      }
    />
  );
  if (!isSupabaseConfigured()) return (<>{header}<SetupNotice /></>);

  const [products, brands, inventory] = await Promise.all([fetchAllProducts(), fetchBrands(), hasInventory()]);
  if (!inventory) return (<>{header}<InventoryMigrationNotice /></>);

  const names = new Map((brands ?? []).map((b) => [b.slug, b.name]));
  const withBrands = products.map((p) => ({ ...p, brandName: names.get(p.brand) }));
  // Server date (UTC); the admin can change it in the form.
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      {header}
      <SaleForm products={withBrands} today={today} />
    </>
  );
}
