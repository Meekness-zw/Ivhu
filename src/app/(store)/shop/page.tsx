import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopCatalog } from "./shop-catalog";
import { getCatalog } from "@/lib/data";

export const metadata: Metadata = {
  title: "Shop all",
  description: "Shop skincare by brand and product type: cleansers, serums, moisturisers, masks and body care.",
};

export default async function ShopPage() {
  const { products, categories, brands } = await getCatalog();
  return (
    <main className="flex-1 px-3 pt-3 pb-24 sm:px-5">
      <div className="mx-auto max-w-[1400px]">
        <div className="rounded-[36px] bg-white px-6 pt-14 pb-10 text-center sm:px-10 sm:pt-20">
          <p className="text-sm text-stone">/ Shop</p>
          <h1 className="animate-fade-up mx-auto mt-4 max-w-3xl text-5xl leading-[1.02] tracking-[-0.03em] sm:text-7xl">
            Everything your skin <span className="font-serif italic">needs</span>, nothing it doesn&apos;t
          </h1>
        </div>
        <Suspense fallback={<div className="mt-3 h-[600px] rounded-[36px] bg-white/50" />}>
          <ShopCatalog products={products} categories={categories} brands={brands} />
        </Suspense>
      </div>
    </main>
  );
}
