import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { fetchAllProducts, fetchBrands } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";
import { PageHeader } from "@/components/admin/ui";
import { BrandsMigrationNotice, SetupNotice } from "@/components/admin/setup-notice";
import { AdminSkeleton } from "@/components/admin/skeleton";
import { TaxonomyManager } from "@/components/admin/taxonomy-manager";

export const metadata: Metadata = { title: "Brands" };

export default function BrandsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Brands />
    </Suspense>
  );
}

async function Brands() {
  await requireAdmin();
  const header = (
    <PageHeader
      title="Brands"
      description="Brands are the main filter in the shop. Shoppers pick a brand first, then narrow it down by product type."
    />
  );
  if (!isSupabaseConfigured()) return (<>{header}<SetupNotice /></>);

  const [brands, products] = await Promise.all([fetchBrands(), fetchAllProducts()]);
  if (!brands) return (<>{header}<BrandsMigrationNotice /></>);
  const counts = Object.fromEntries(brands.map((b) => [b.slug, products.filter((p) => p.brand === b.slug).length]));

  return (
    <>
      {header}
      <TaxonomyManager kind="brand" items={brands} counts={counts} />
    </>
  );
}
