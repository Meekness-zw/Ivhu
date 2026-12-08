import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductVisual } from "@/components/product-visual";
import { ProductCard } from "@/components/product-card";
import { AddToBag } from "./add-to-bag";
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
      <div className="mx-auto grid max-w-[1400px] gap-3 lg:grid-cols-[1.15fr_1fr]">
        <div className="aspect-[4/5] animate-pulse rounded-[36px] bg-sand sm:aspect-square lg:aspect-[5/6]" />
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
  const related = [
    ...products.filter((p) => p.slug !== product.slug && p.brand === product.brand && p.category === product.category),
    ...products.filter((p) => p.slug !== product.slug && p.brand !== product.brand && p.category === product.category),
    ...products.filter((p) => p.slug !== product.slug && p.category !== product.category && p.bestSeller),
  ].slice(0, 3);

  return (
    <main className="flex-1 px-3 pt-3 pb-24 sm:px-5">
      <div className="mx-auto grid max-w-[1400px] gap-3 lg:grid-cols-[1.15fr_1fr]">
        <div className="relative lg:sticky lg:top-[84px] lg:self-start">
          <ProductVisual
            product={product}
            priority
            motion="float"
            scale={1.12}
            sizes="(min-width: 1024px) 55vw, 100vw"
            className="aspect-[4/5] w-full rounded-[36px] sm:aspect-square lg:aspect-[5/6]"
          />
          <div className="absolute top-6 left-6 flex gap-2">
            {product.isNew && <span className="rounded-full bg-mist/90 px-3 py-1 text-xs text-moss backdrop-blur">New</span>}
            {product.bestSeller && (
              <span className="rounded-full bg-white/80 px-3 py-1 text-xs backdrop-blur">Best seller</span>
            )}
          </div>
        </div>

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

          <div className="mt-8 flex items-center gap-3">
            <span className="text-3xl tracking-tight tabular-nums">{formatPrice(product.price)}</span>
            {product.compareAt && (
              <span className="text-lg text-stone line-through">{formatPrice(product.compareAt)}</span>
            )}
            <span className="ml-auto rounded-full px-3 py-1 text-xs ring-1 ring-black/10">{product.size}</span>
          </div>

          <p className="mt-8 leading-relaxed text-ink-soft">{product.description}</p>

          <div className="mt-6 flex flex-wrap gap-2">
            {product.keyIngredients.map((i) => (
              <span key={i} className="rounded-full bg-mist px-3 py-1.5 text-xs text-moss">
                {i}
              </span>
            ))}
          </div>

          <AddToBag slug={product.slug} inStock={product.inStock} />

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
        <section className="mx-auto mt-24 max-w-[1400px]">
          <div data-reveal className="flex items-end justify-between px-2">
            <h2 className="text-3xl tracking-[-0.03em] sm:text-5xl">
              Pairs <span className="font-serif italic">beautifully</span> with
            </h2>
            <Link href="/shop" className="hidden rounded-full px-5 py-2 text-sm ring-1 ring-ink/70 hover:bg-ink hover:text-white sm:inline-block">
              Shop all
            </Link>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p, i) => (
              <ProductCard key={p.slug} product={p} index={i} columns={3} />
            ))}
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
