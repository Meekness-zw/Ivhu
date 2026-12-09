import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { fetchAllProducts, fetchBrands, fetchCategories, fetchProductById, hasGallery, hasInventory, hasVariants } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";
import { PageHeader } from "@/components/admin/ui";
import { SetupNotice } from "@/components/admin/setup-notice";
import { AdminSkeleton } from "@/components/admin/skeleton";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Edit product" };

/** "/admin/products/new" is prerendered; real product ids render on demand. */
export function generateStaticParams() {
  return [{ id: "new" }];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: PageProps<"/admin/products/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";

  const header = (
    <PageHeader
      title={isNew ? "Add a product" : "Edit product"}
      action={
        <Link href="/admin/products" className="text-sm text-stone hover:text-ink">
          ← All products
        </Link>
      }
    />
  );
  if (!isSupabaseConfigured()) return (<>{header}<SetupNotice /></>);
  if (!isNew && !UUID.test(id)) notFound();

  const [product, categories, brands, all, inventory, variantsReady, galleryReady] = await Promise.all([
    isNew ? Promise.resolve(null) : fetchProductById(id),
    fetchCategories(),
    fetchBrands(),
    fetchAllProducts(),
    hasInventory(),
    hasVariants(),
    hasGallery(),
  ]);
  if (!isNew && !product) notFound();

  return (
    <>
      {header}
      <ProductForm product={product} categories={categories} brands={brands} nextPosition={all.length} inventory={inventory} variantsReady={variantsReady} galleryReady={galleryReady} />
    </>
  );
}
