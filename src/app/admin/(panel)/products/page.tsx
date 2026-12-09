import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { fetchAllProducts, fetchBrands, fetchCategories, hasInventory } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";
import { PageHeader } from "@/components/admin/ui";
import { BrandsMigrationNotice, InventoryMigrationNotice, SetupNotice } from "@/components/admin/setup-notice";
import { AdminSkeleton } from "@/components/admin/skeleton";
import { ProductsTable } from "@/components/admin/products-table";
import { BulkReprice } from "@/components/admin/bulk-reprice";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Products searchParams={searchParams} />
    </Suspense>
  );
}

async function Products({ searchParams }: { searchParams: PageProps<"/admin/products">["searchParams"] }) {
  await requireAdmin();
  const header = (
    <PageHeader
      title="Products"
      description="Reprice, restock or hide products right from the list. At 0 in stock a product is hidden from the store. Changes go live immediately."
      action={
        <Link href="/admin/products/new" className="inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm text-white hover:bg-ink-soft">
          + Add product
        </Link>
      }
    />
  );
  if (!isSupabaseConfigured()) return (<>{header}<SetupNotice /></>);

  const [products, categories, brands, inventory, params] = await Promise.all([
    fetchAllProducts(),
    fetchCategories(),
    fetchBrands(),
    hasInventory(),
    searchParams,
  ]);
  const saved = typeof params.saved === "string" ? params.saved : null;

  return (
    <>
      {header}
      {saved && (
        <p role="status" className="animate-fade-in rounded-2xl bg-mist px-4 py-3 text-sm text-moss">
          “{saved}” saved. It&apos;s live on the store.
        </p>
      )}
      {!brands && <BrandsMigrationNotice />}
      {!inventory && <InventoryMigrationNotice />}
      <ProductsTable products={products} categories={categories} brands={brands ?? []} inventory={inventory} />
      <BulkReprice categories={categories} brands={brands ?? []} />
    </>
  );
}
