"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { saveContent } from "@/app/admin/actions";
import { ProductVisual } from "@/components/product-visual";
import type { HeroSlide, Product, SiteContent } from "@/lib/types";
import { ImageUpload } from "./image-upload";
import { Field, inputClass, Notice, Panel, SubmitButton } from "./ui";

const MAX_SLIDES = 6;

export function HomepageEditor({ content, products }: { content: SiteContent; products: Product[] }) {
  const [state, action, pending] = useActionState(saveContent, null);
  const [data, setData] = useState<SiteContent>(content);
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  const setHero = (patch: Partial<SiteContent["hero"]>) => setData((d) => ({ ...d, hero: { ...d.hero, ...patch } }));
  const setSlide = (i: number, patch: Partial<HeroSlide>) =>
    setHero({ slides: data.hero.slides.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const moveSlide = (i: number, dir: -1 | 1) => {
    const slides = [...data.hero.slides];
    [slides[i], slides[i + dir]] = [slides[i + dir], slides[i]];
    setHero({ slides });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData();
        fd.set("payload", JSON.stringify(data));
        startTransition(() => action(fd));
      }}
      className="space-y-3"
    >
      <Panel title="Hero text">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Small heading">
            <input value={data.hero.eyebrow} onChange={(e) => setHero({ eyebrow: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Main headline" hint="Put *stars* around words to show them in the elegant italic font.">
            <input value={data.hero.headline} onChange={(e) => setHero({ headline: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Intro text" className="sm:col-span-2">
            <textarea rows={2} value={data.hero.subtext} onChange={(e) => setHero({ subtext: e.target.value })} className={inputClass} />
          </Field>
        </div>
      </Panel>

      <Panel
        title="Hero slides"
        description="The products that rotate in the big homepage banner. Upload a photo to replace the illustration (landscape or square photos work best)."
      >
        <div className="space-y-3">
          {data.hero.slides.map((slide, i) => {
            const product = bySlug.get(slide.productSlug);
            return (
              <div key={i} className="grid gap-4 rounded-2xl bg-cream/60 p-4 md:grid-cols-[200px_1fr]">
                <div>
                  <ImageUpload
                    value={slide.image}
                    onChange={(url) => setSlide(i, { image: url })}
                    folder="homepage"
                    label="Slide photo"
                    aspect="aspect-square"
                    emptyHint="Optional"
                  />
                  {!slide.image && product && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-stone">
                      <ProductVisual product={product} className="size-10 rounded-lg" sizes="40px" />
                      Currently showing the product {product.image ? "photo" : "illustration"}
                    </div>
                  )}
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm text-stone">Slide {i + 1}</p>
                    <div className="flex gap-1">
                      <IconButton label="Move up" disabled={i === 0} onClick={() => moveSlide(i, -1)}>
                        ↑
                      </IconButton>
                      <IconButton label="Move down" disabled={i === data.hero.slides.length - 1} onClick={() => moveSlide(i, 1)}>
                        ↓
                      </IconButton>
                      <IconButton
                        label="Remove slide"
                        disabled={data.hero.slides.length === 1}
                        onClick={() => setHero({ slides: data.hero.slides.filter((_, j) => j !== i) })}
                      >
                        ✕
                      </IconButton>
                    </div>
                  </div>
                  <Field label="Product">
                    <select value={slide.productSlug} onChange={(e) => setSlide(i, { productSlug: e.target.value })} className={inputClass}>
                      {!product && <option value={slide.productSlug}>Missing product — pick another</option>}
                      {products.map((p) => (
                        <option key={p.id} value={p.slug}>
                          {p.name}
                          {p.published ? "" : " (hidden)"}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Caption">
                    <input value={slide.blurb} onChange={(e) => setSlide(i, { blurb: e.target.value })} className={inputClass} />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Type">
                      <input value={slide.type} onChange={(e) => setSlide(i, { type: e.target.value })} placeholder="Face oil" className={inputClass} />
                    </Field>
                    <Field label="Used for">
                      <input value={slide.usedFor} onChange={(e) => setSlide(i, { usedFor: e.target.value })} placeholder="Dry skin" className={inputClass} />
                    </Field>
                  </div>
                </div>
              </div>
            );
          })}
          {data.hero.slides.length < MAX_SLIDES && products.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setHero({
                  slides: [...data.hero.slides, { productSlug: products[0].slug, image: null, blurb: products[0].subtitle, type: "", usedFor: "" }],
                })
              }
              className="w-full rounded-2xl border border-dashed border-black/15 py-4 text-sm text-stone transition hover:border-ink hover:text-ink"
            >
              + Add slide
            </button>
          )}
        </div>
      </Panel>

      <div id="settings" className="scroll-mt-5">
        <Panel title="Store settings">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Free delivery over ($)" hint="Shown in the cart progress bar and on product pages. Use 0 for always free.">
              <input
                type="number"
                min={0}
                step="0.01"
                value={data.freeShippingThreshold}
                onChange={(e) => setData((d) => ({ ...d, freeShippingThreshold: Number(e.target.value) }))}
                className={inputClass}
              />
            </Field>
            <div className="rounded-2xl bg-cream/60 p-4 text-sm text-ink-soft">
              Category card photos on the homepage are set on the{" "}
              <Link href="/admin/categories" className="text-ink underline underline-offset-4">
                Categories
              </Link>{" "}
              page. Product photos are set on each product.
            </div>
          </div>
        </Panel>
      </div>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-full bg-white/85 p-2 ring-1 ring-black/5 backdrop-blur-xl">
        <SubmitButton pending={pending}>Publish homepage</SubmitButton>
        <Link href="/" target="_blank" className="text-sm text-stone hover:text-ink">
          Preview store ↗
        </Link>
        <div className="ml-auto">
          <Notice state={state} />
        </div>
      </div>
    </form>
  );
}

function IconButton({ label, children, ...props }: { label: string; children: React.ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-8 place-items-center rounded-full bg-white text-sm ring-1 ring-black/5 transition hover:bg-ink hover:text-white disabled:opacity-30 disabled:hover:bg-white disabled:hover:text-ink"
      {...props}
    >
      {children}
    </button>
  );
}
