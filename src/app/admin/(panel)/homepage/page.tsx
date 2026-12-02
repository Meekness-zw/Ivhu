import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { fetchAllProducts, fetchContent } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";
import { PageHeader } from "@/components/admin/ui";
import { SetupNotice } from "@/components/admin/setup-notice";
import { AdminSkeleton } from "@/components/admin/skeleton";
import { HomepageEditor } from "@/components/admin/homepage-editor";

export const metadata: Metadata = { title: "Homepage & settings" };

export default function HomepagePage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Homepage />
    </Suspense>
  );
}

async function Homepage() {
  await requireAdmin();
  const header = (
    <PageHeader
      title="Homepage & settings"
      description="Change the hero text, the rotating hero products and their photos, and store-wide settings."
    />
  );
  if (!isSupabaseConfigured()) return (<>{header}<SetupNotice /></>);

  const [content, products] = await Promise.all([fetchContent(), fetchAllProducts()]);
  return (
    <>
      {header}
      <HomepageEditor content={content} products={products} />
    </>
  );
}
