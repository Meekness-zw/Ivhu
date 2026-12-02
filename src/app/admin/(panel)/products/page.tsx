import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { fetchAllProducts, fetchCategories } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";
import { PageHeader } from "@/components/admin/ui";
import { SetupNotice } from "@/components/admin/setup-notice";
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
      description="Reprice, hide or mark products sold out right from the list. Changes go live immediately."
      action={
        <Link href="/admin/products/new" className="inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm text-white hover:bg-ink-soft">
          + Add product
        </Link>
      }
    />
  );
  if (!isSupabaseConfigured()) return (<>{header}<SetupNotice /></>);

  const [products, categories, params] = await Promise.all([fetchAllProducts(), fetchCategories(), searchParams]);
  const saved = typeof params.saved === "string" ? params.saved : null;

  return (
    <>
      {header}
      {saved && (
        <p role="status" className="animate-fade-in rounded-2xl bg-sage px-4 py-3 text-sm text-sage-deep">
          “{saved}” saved — it&apos;s live on the store.
        </p>
      )}
      <ProductsTable products={products} categories={categories} />
      <BulkReprice categories={categories} />
    </>
  );
}
