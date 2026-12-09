import Link from "next/link";
import { Hero } from "@/components/hero";
import { BestSellers } from "@/components/best-sellers";
import { Newsletter } from "@/components/newsletter";
import { BrandValues } from "@/components/brand-values";
import { reveal } from "@/lib/reveal";
import { ProductVisual } from "@/components/product-visual";
import { ArrowUpRight } from "@/components/icons";
import Image from "next/image";
import { formatPrice } from "@/lib/format";
import { getCatalog, getContent } from "@/lib/data";
import type { ResolvedSlide } from "@/components/hero";

const reviews = [
  {
    quote: "My skin has never felt this calm. The marula oil disappears in seconds and the glow is unreal.",
    name: "Tariro M.",
    product: "Marula Glow Oil",
  },
  {
    quote: "Finally a sunscreen with no white cast on my skin. I wear it every single day now.",
    name: "Nyasha K.",
    product: "Sun Veil SPF 30",
  },
  {
    quote: "The cloud cream is pure comfort. I wake up with soft, bouncy skin, even in winter.",
    name: "Rudo C.",
    product: "Shea Cloud Cream",
  },
];

export default async function Home() {
  const [{ products, categories, brands }, content] = await Promise.all([getCatalog(), getContent()]);
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  // Hero slides edited in Admin → Homepage. A slide photo replaces the product illustration.
  const slides: ResolvedSlide[] = content.hero.slides.flatMap((s) => {
    const product = bySlug.get(s.productSlug);
    if (!product) return [];
    return [{ ...s, slug: s.productSlug, product: { ...product, image: s.image || product.image } }];
  });
  if (!slides.length && products[0]) {
    slides.push({ slug: products[0].slug, product: products[0], blurb: products[0].subtitle, type: "", usedFor: "" });
  }

  const countsByCategory = categories
    .map((c) => ({ label: c.name, href: `/shop?type=${c.slug}`, count: products.filter((p) => p.category === c.slug).length }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);
  const counts = [...countsByCategory.slice(0, 1), { label: "Skincare", href: "/shop", count: products.length }];

  // Brands with products. The section only appears once there's more than one brand.
  const featuredBrands = brands
    .map((b) => ({ ...b, count: products.filter((p) => p.brand === b.slug).length }))
    .filter((b) => b.count > 0)
    .slice(0, 8);

  // Up to four categories that have products, in the admin's chosen order.
  const featuredCategories = categories
    .map((c) => {
      const items = products.filter((p) => p.category === c.slug);
      return { ...c, cover: items[0], from: Math.min(...items.map((p) => p.price)) };
    })
    .filter((c) => c.cover)
    .slice(0, 4);

  return (
    <main className="flex-1">
      {slides.length > 0 && (
        <Hero
          eyebrow={content.hero.eyebrow}
          headline={content.hero.headline}
          subtext={content.hero.subtext}
          slides={slides}
          counts={counts}
        />
      )}
      <BestSellers products={products} />
      <BrandValues />

      {/* Shop by brand */}
      {featuredBrands.length > 1 && (
        <section className="px-3 pt-24 sm:px-5 sm:pt-32">
          <div className="mx-auto max-w-[1400px]">
            <div data-reveal className="flex flex-col gap-4 px-2 md:flex-row md:items-end md:justify-between">
              <h2 className="text-4xl leading-[1.05] tracking-[-0.03em] sm:text-5xl">
                Shop by <span className="font-serif text-moss italic">brand</span>
              </h2>
              <p className="max-w-sm text-ink-soft md:text-right">
                Hand-picked labels that share our love of gentle, honest skincare.
              </p>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
              {featuredBrands.map((b, i) => (
                <Link
                  key={b.slug}
                  href={`/shop?brand=${b.slug}`}
                  {...reveal(i, 90)}
                  className="group flex flex-col rounded-[30px] bg-white p-2 ring-1 ring-black/[0.04] transition duration-500 ease-out hover:-translate-y-1.5 hover:ring-sage/60"
                >
                  <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-[24px] bg-mist">
                    {b.image ? (
                      <Image
                        src={b.image}
                        alt=""
                        fill
                        sizes="(min-width: 768px) 25vw, 50vw"
                        className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                      />
                    ) : (
                      <span className="font-serif text-6xl text-moss italic transition duration-700 group-hover:scale-110">
                        {b.name.charAt(0).toLowerCase()}
                      </span>
                    )}
                  </div>
                  <div className="flex items-start justify-between gap-2 px-4 pt-4 pb-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-xl tracking-tight">{b.name}</h3>
                      <p className="text-sm text-stone">
                        {b.count} product{b.count === 1 ? "" : "s"}
                      </p>
                    </div>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-mist text-moss transition duration-300 group-hover:rotate-45 group-hover:bg-moss group-hover:text-white">
                      <ArrowUpRight width={16} height={16} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured categories */}
      <section className="px-3 pt-24 sm:px-5 sm:pt-32">
        <div className="mx-auto max-w-[1400px]">
          <div data-reveal className="flex flex-col gap-6 px-2 md:flex-row md:items-end md:justify-between">
            <h2 className="max-w-md text-4xl leading-[1.05] tracking-[-0.03em] sm:text-5xl">
              <span className="font-serif">Featured</span> rituals, shop our{" "}
              <span className="font-serif italic">top</span> picks
            </h2>
            <div className="max-w-sm md:text-right">
              <p className="text-ink-soft">
                From first cleanse to last layer, <span className="text-stone">thoughtful formulas for every step</span>{" "}
                of your routine, made to work beautifully together.
              </p>
              <Link
                href="/shop"
                className="mt-4 inline-block rounded-full px-5 py-2 text-sm ring-1 ring-ink/70 transition hover:bg-ink hover:text-white"
              >
                View all products
              </Link>
            </div>
          </div>

          <div className="no-scrollbar mt-10 flex snap-x gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-4 md:overflow-visible">
            {featuredCategories.map((c, i) => (
              <div key={c.slug} {...reveal(i, 110)} className="w-[72%] shrink-0 snap-start sm:w-[45%] md:w-auto">
              <Link
                href={`/shop?type=${c.slug}`}
                className="group block rounded-[30px] bg-white p-2 ring-1 ring-black/[0.04] transition duration-500 ease-out hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-28px_rgba(59,33,22,0.3)]"
              >
                <div className="flex items-start justify-between px-4 pt-3 pb-4">
                  <div>
                    <h3 className="text-xl tracking-tight">{c.name}</h3>
                    <p className="text-sm text-stone">from {formatPrice(c.from)}</p>
                  </div>
                  <span className="grid size-9 place-items-center rounded-full bg-mist text-moss transition duration-300 group-hover:rotate-45 group-hover:bg-moss group-hover:text-white">
                    <ArrowUpRight width={16} height={16} />
                  </span>
                </div>
                {c.image ? (
                  <div className="relative aspect-square overflow-hidden rounded-[24px] bg-sand">
                    <Image
                      src={c.image}
                      alt={c.name}
                      fill
                      sizes="(min-width: 768px) 25vw, 70vw"
                      className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <ProductVisual product={c.cover} motion="hover" className="aspect-square rounded-[24px]" scale={0.95} />
                )}
              </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="px-3 pt-24 sm:px-5 sm:pt-32">
        <div className="mx-auto max-w-[1400px]">
          <div data-reveal className="px-2 text-center">
            <p className="text-sm tracking-[0.04em] uppercase">Loved by real skin</p>
            <h2 className="mt-4 text-4xl tracking-[-0.03em] sm:text-5xl">
              Kind words from the <span className="font-serif italic">ivhu</span> community
            </h2>
          </div>
          <div className="mt-12 grid gap-3 md:grid-cols-3">
            {reviews.map((r, i) => (
              <figure key={r.name} {...reveal(i, 120, 3)} className="flex flex-col justify-between rounded-[30px] bg-white p-8">
                <div>
                  <p aria-label="5 out of 5 stars" className="text-sm tracking-[0.2em] text-caramel">
                    ★★★★★
                  </p>
                  <blockquote className="mt-5 text-xl leading-snug tracking-tight">“{r.quote}”</blockquote>
                </div>
                <figcaption className="mt-10 flex items-center justify-between text-sm">
                  <span>{r.name}</span>
                  <span className="text-stone">{r.product}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="px-3 pt-24 pb-3 sm:px-5 sm:pt-32">
        <div data-reveal className="relative mx-auto flex max-w-[1400px] flex-col items-center overflow-hidden rounded-[36px] bg-mist px-6 py-16 text-center sm:py-20">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="animate-drift absolute -bottom-24 -left-10 size-96 rounded-full bg-white/70 blur-3xl" />
            <div className="animate-drift-slow absolute -top-16 right-10 size-72 rounded-full bg-sage/30 blur-3xl" />
          </div>
          <p className="relative text-sm text-moss">/ Join the circle</p>
          <h2 className="relative mt-4 max-w-2xl text-4xl leading-[1.05] tracking-[-0.03em] sm:text-6xl">
            Get <span className="font-serif text-moss italic">10% off</span> your first order
          </h2>
          <p className="relative mt-4 max-w-md text-ink-soft">
            Skincare tips, new launches and early access, delivered gently and never too often.
          </p>
          <div className="relative mt-8 flex w-full justify-center">
            <Newsletter />
          </div>
        </div>
      </section>
    </main>
  );
}
