import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { fetchAllProducts, fetchBrands, fetchCategories, fetchContent, fetchSales } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";
import { formatPrice, LOW_STOCK } from "@/lib/format";
import { PageHeader, Panel } from "@/components/admin/ui";
import { BrandsMigrationNotice, InventoryMigrationNotice, SetupNotice } from "@/components/admin/setup-notice";
import { AdminSkeleton } from "@/components/admin/skeleton";
import { ImportStarter } from "./import-starter";

export default function DashboardPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  await requireAdmin();

  if (!isSupabaseConfigured()) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <SetupNotice />
      </>
    );
  }

  const thisMonth = new Date().toISOString().slice(0, 7);
  let products, categories, brands, content, sales;
  try {
    [products, categories, brands, content, sales] = await Promise.all([
      fetchAllProducts(),
      fetchCategories(),
      fetchBrands(),
      fetchContent(),
      fetchSales(thisMonth),
    ]);
  } catch (e) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <Panel title="Couldn't reach the database">
          <p className="text-sm text-ink-soft">
            {e instanceof Error ? e.message : "Unknown error"}. If you haven&apos;t yet, run{" "}
            <code className="rounded bg-cream px-1.5 py-0.5 text-xs">supabase/schema.sql</code> in the Supabase SQL
            Editor, then refresh.
          </p>
        </Panel>
      </>
    );
  }

  const live = products.filter((p) => p.published);
  const soldOut = products.filter((p) => !p.inStock || p.stock === 0);
  const low = products.filter((p) => p.stock != null && p.stock > 0 && p.stock <= LOW_STOCK);
  const revenue = (sales ?? []).reduce((n, x) => n + x.total, 0);
  const noPhoto = products.filter((p) => !p.image);
  const noBrand = brands ? products.filter((p) => !p.brand) : [];

  const stats = [
    { label: "In the store", value: live.filter((p) => p.inStock).length, href: "/admin/products" },
    { label: "Out of stock", value: soldOut.length, href: "/admin/inventory" },
    { label: `Running low (${LOW_STOCK} or fewer)`, value: low.length, href: "/admin/inventory" },
    { label: "Sales this month", value: sales ? formatPrice(revenue) : "–", href: "/admin/sales" },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Everything in the store at a glance."
        action={
          <Link href="/admin/products/new" className="inline-flex h-11 items-center rounded-full bg-ink px-6 text-sm text-white hover:bg-ink-soft">
            + Add product
          </Link>
        }
      />

      {!brands && <BrandsMigrationNotice />}
      {!sales && <InventoryMigrationNotice />}

      {products.length === 0 && (
        <Panel title="Your catalog is empty" description="Start from the ivhu starter products and edit from there, or add your own.">
          <ImportStarter />
        </Panel>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-[28px] bg-white p-6 ring-1 ring-black/[0.04] transition hover:-translate-y-0.5">
            <p className="text-sm text-stone">{s.label}</p>
            <p className="mt-2 font-serif text-5xl">{s.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Needs attention">
          <ul className="space-y-2 text-sm">
            {soldOut.map((p) => (
              <AttentionItem key={p.id} href={`/admin/products/${p.id}`} label={p.name} tag="Out of stock, hidden" />
            ))}
            {low.map((p) => (
              <AttentionItem key={`low-${p.id}`} href={`/admin/products/${p.id}`} label={p.name} tag={`${p.stock} left`} />
            ))}
            {noBrand.slice(0, 6).map((p) => (
              <AttentionItem key={`brand-${p.id}`} href={`/admin/products/${p.id}`} label={p.name} tag="No brand" />
            ))}
            {noPhoto.slice(0, 6).map((p) => (
              <AttentionItem key={`photo-${p.id}`} href={`/admin/products/${p.id}`} label={p.name} tag="No photo yet" />
            ))}
            {!soldOut.length && !low.length && !noPhoto.length && !noBrand.length && <li className="text-stone">All good, nothing to fix.</li>}
          </ul>
        </Panel>

        <Panel title="Quick links">
          <div className="grid gap-2 sm:grid-cols-2">
            <QuickLink href="/admin/sales/new" title="Record a sale" text="Sold in person or on social media" />
            <QuickLink href="/admin/inventory" title="Inventory" text="Stock for every product and option" />
            <QuickLink href="/admin/products" title="Reprice products" text="Edit prices inline or in bulk" />
            <QuickLink href="/admin/homepage" title="Homepage images" text={`${content.hero.slides.length} hero slides`} />
            <QuickLink href="/admin/brands" title="Brands" text={brands ? `${brands.length} brands` : "Needs a quick database update"} />
            <QuickLink href="/admin/categories" title="Product types" text={`${categories.length} types`} />
            <QuickLink href="/admin/homepage#settings" title="Free delivery" text={`Over ${formatPrice(content.freeShippingThreshold)}`} />
          </div>
        </Panel>
      </div>
    </>
  );
}

function AttentionItem({ href, label, tag }: { href: string; label: string; tag: string }) {
  return (
    <li>
      <Link href={href} className="flex items-center justify-between rounded-2xl bg-cream/70 px-4 py-3 transition hover:bg-sand/60">
        <span>{label}</span>
        <span className="text-xs text-stone">{tag}</span>
      </Link>
    </li>
  );
}

function QuickLink({ href, title, text }: { href: string; title: string; text: string }) {
  return (
    <Link href={href} className="rounded-2xl bg-cream/70 p-4 transition hover:bg-sand/60">
      <p>{title}</p>
      <p className="text-xs text-stone">{text}</p>
    </Link>
  );
}
