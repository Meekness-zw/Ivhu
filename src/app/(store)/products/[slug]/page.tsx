import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductCarousel } from "@/components/product-carousel";
import { ProductGallery } from "./gallery";
import { Purchase } from "./purchase";
import { formatPrice } from "@/lib/format";
import { getCatalog, getContent } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const { products } = await getCatalog();
  // Cache Components needs at least one entry; an empty catalog just renders the 404 page.
  return products.length ? products.map((p) => ({ slug: p.slug })) : [{ slug: "coming-soon" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = (await getCatalog()).products.find((p) => p.slug === slug);
  return product ? { title: product.name, description: product.description } : {};
}

export default function ProductPage({ params }: Props) {
  // Params are read inside Suspense so navigation can show the placeholder instantly.
  // All real products are prerendered via generateStaticParams, so shoppers won't see it.
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

function ProductSkeleton() {
  return (
    <main className="flex-1 px-3 pt-3 pb-24 sm:px-5">
      <div className="mx-auto grid max-w-[1400px] gap-3 lg:grid-cols-2">
        <div className="h-[520px] animate-pulse rounded-[36px] bg-white lg:h-[640px]" />
        <div className="h-[600px] animate-pulse rounded-[36px] bg-white" />
      </div>
    </main>
  );
}

async function ProductContent({ params }: Props) {
  const { slug } = await params;
  const [{ products, categories, brands }, content] = await Promise.all([getCatalog(), getContent()]);
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const category = categories.find((c) => c.slug === product.category);
  const brand = brands.find((b) => b.slug === product.brand);
  // Closest matches first: same brand and type, then same type, then same brand, then best sellers.
  const others = products.filter((p) => p.slug !== product.slug);
  const related = [
    ...new Set([
      ...others.filter((p) => p.brand === product.brand && p.category === product.category),
      ...others.filter((p) => p.category === product.category),
      ...others.filter((p) => p.brand === product.brand),
      ...others.filter((p) => p.bestSeller),
    ]),
  ].slice(0, 12);

  return (
    <main className="flex-1 px-3 pt-3 pb-24 sm:px-5">
      <div className="mx-auto grid max-w-[1400px] gap-3 lg:grid-cols-2">
        {/* Photo, framed and kept to a size that fits on screen */}
        <figure className="relative flex flex-col items-center justify-center rounded-[36px] bg-white px-6 pt-16 pb-7 sm:px-10 sm:pt-14 sm:pb-8 lg:sticky lg:top-[84px] lg:min-h-[calc(100vh-108px)] lg:self-start">
          <div className="absolute top-6 left-6 flex gap-2">
            {product.isNew && <span className="rounded-full bg-mist px-3 py-1 text-[11px] tracking-wide text-moss">New</span>}
            {product.bestSeller && <span className="rounded-full px-3 py-1 text-[11px] tracking-wide ring-1 ring-black/10">Best seller</span>}
          </div>
          <ProductGallery product={product} />
          {(brand || product.size) && (
            <figcaption className="mt-6 flex items-center gap-3 text-[11px] tracking-[0.22em] text-stone uppercase">
              {brand && <span>{brand.name}</span>}
              {brand && product.size && <span aria-hidden className="h-px w-6 bg-sand" />}
              {product.size && <span>{product.size}</span>}
            </figcaption>
          )}
        </figure>

        <div className="animate-fade-up rounded-[36px] bg-white p-6 sm:p-10">
          <nav className="text-sm text-stone" aria-label="Breadcrumb">
            <Link href="/shop" className="hover:text-ink">
              / Shop
            </Link>{" "}
            {brand && (
              <Link href={`/shop?brand=${brand.slug}`} className="hover:text-ink">
                / {brand.name}
              </Link>
            )}{" "}
            {category && (
              <Link href={`/shop?${brand ? `brand=${brand.slug}&` : ""}type=${category.slug}`} className="hover:text-ink">
                / {category.name}
              </Link>
            )}
          </nav>

          {brand && (
            <Link
              href={`/shop?brand=${brand.slug}`}
              className="mt-8 inline-flex rounded-full bg-mist px-3 py-1 text-xs tracking-[0.18em] text-moss uppercase transition hover:bg-moss hover:text-white"
            >
              {brand.name}
            </Link>
          )}
          <h1 className={`${brand ? "mt-4" : "mt-8"} font-sans text-5xl leading-[1] tracking-[-0.03em] sm:text-6xl`}>{product.name}</h1>
          <p className="mt-3 text-lg text-ink-soft">{product.subtitle}</p>

          <Purchase product={product}>
          <p className="mt-8 leading-relaxed text-ink-soft">{product.description}</p>

          <div className="mt-6 flex flex-wrap gap-2">
            {product.keyIngredients.map((i) => (
              <span key={i} className="rounded-full bg-mist px-3 py-1.5 text-xs text-moss">
                {i}
              </span>
            ))}
          </div>

          </Purchase>

          <div className="mt-10 divide-y divide-black/5 border-y border-black/5">
            <Accordion title="How to use" open>
              {product.howToUse}
            </Accordion>
            <Accordion title="Key ingredients">
              {product.keyIngredients.join(", ")}. Free from parabens, sulphates, mineral oil and synthetic fragrance.
            </Accordion>
            <Accordion title="Delivery & returns">
              Free delivery on orders over {formatPrice(content.freeShippingThreshold)}. Unopened products can be returned within 30 days.
            </Accordion>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mx-auto mt-20 max-w-[1400px]">
          <div data-reveal className="flex items-end justify-between px-2">
            <h2 className="text-3xl tracking-[-0.03em] sm:text-4xl">
              Pairs <span className="font-serif italic">beautifully</span> with
            </h2>
            <Link href="/shop" className="hidden rounded-full px-5 py-2 text-sm ring-1 ring-ink/70 hover:bg-ink hover:text-white sm:inline-block">
              Shop all
            </Link>
          </div>
          <div className="mt-8">
            <ProductCarousel products={related} />
          </div>
        </section>
      )}
    </main>
  );
}

function Accordion({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group py-5">
      <summary className="flex cursor-pointer items-center justify-between text-lg tracking-tight">
        {title}
        <span className="grid size-8 place-items-center rounded-full bg-cream text-lg leading-none transition group-open:rotate-45">
          +
        </span>
      </summary>
      <p className="mt-3 pr-10 text-sm leading-relaxed text-ink-soft">{children}</p>
    </details>
  );
}
