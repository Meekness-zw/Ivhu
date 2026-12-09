"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { saveProduct } from "@/app/admin/actions";
import { ProductCard } from "@/components/product-card";
import { CartProvider } from "@/components/cart-provider";
import { slugify } from "@/lib/format";
import type { Brand, Category, Product, ProductShape, ProductVisualStyle } from "@/lib/types";
import { ImageUpload } from "./image-upload";
import { VariantsEditor } from "./variants-editor";
import { GalleryUpload } from "./gallery-upload";
import { Field, inputClass, Notice, Panel, SubmitButton, Toggle } from "./ui";

const SHAPES: { value: ProductShape; label: string }[] = [
  { value: "pump", label: "Pump bottle" },
  { value: "dropper", label: "Dropper" },
  { value: "jar", label: "Jar" },
  { value: "tube", label: "Tube" },
];

const DEFAULT_VISUAL: ProductVisualStyle = {
  shape: "pump",
  bg: "#f6ebdd",
  body: "#fbfaf7",
  cap: "#3b2116",
  label: "#ffffff",
  deco: "none",
};

/** brands is null until the brands migration has been run; the field is hidden then. */
type Props = {
  product: Product | null;
  categories: Category[];
  brands: Brand[] | null;
  nextPosition: number;
  /** True once the inventory database update has been run: shows the stock count. */
  inventory: boolean;
  /** True once the variants database update has been run: shows the options editor. */
  variantsReady: boolean;
  /** True once the photo gallery database update has been run: shows "More photos". */
  galleryReady: boolean;
};

export function ProductForm({ product, categories, brands, nextPosition, inventory, variantsReady, galleryReady }: Props) {
  const [state, action, pending] = useActionState(saveProduct, null);

  // Live values used for the preview card.
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [subtitle, setSubtitle] = useState(product?.subtitle ?? "");
  const [price, setPrice] = useState(product ? product.price.toFixed(2) : "");
  const [compareAt, setCompareAt] = useState(product?.compareAt ? product.compareAt.toFixed(2) : "");
  const [size, setSize] = useState(product?.size ?? "");
  const [image, setImage] = useState<string | null>(product?.image ?? null);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [visual, setVisual] = useState<ProductVisualStyle>(product?.visual ?? DEFAULT_VISUAL);
  const [inStock, setInStock] = useState(product?.inStock ?? true);
  const [stock, setStock] = useState(product?.stock == null ? "" : String(product.stock));
  const stockCount = stock === "" ? null : Number(stock);
  // With options, the product's stock is the total of its options.
  const [optionCount, setOptionCount] = useState(product?.variants?.length ?? 0);
  const [optionStock, setOptionStock] = useState<number | null>(product?.variants?.length ? (product.stock ?? null) : null);
  const [isNew, setIsNew] = useState(product?.isNew ?? !product);

  const preview: Product = {
    id: product?.id ?? "preview",
    slug: slug || "preview",
    name: name || "Product name",
    subtitle: subtitle || "Short description",
    brand: "",
    category: "",
    size: size.toUpperCase() || "50ML",
    price: Number(price) || 0,
    compareAt: Number(compareAt) > Number(price) ? Number(compareAt) : null,
    isNew,
    inStock: inventory ? (optionCount ? optionStock === null || optionStock > 0 : stockCount === null || stockCount > 0) : inStock,
    published: true,
    description: "",
    keyIngredients: [],
    howToUse: "",
    visual,
    image,
    position: 0,
  };

  return (
    <form
      // Submit manually so the form isn't cleared if saving fails.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="grid gap-3 xl:grid-cols-[1fr_340px]"
    >
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <input type="hidden" name="position" value={product?.position ?? nextPosition} />

      <div className="space-y-3">
        <Panel title="Details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" className="sm:col-span-2">
              <input
                name="name"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                placeholder="Marula Glow Oil"
                className={inputClass}
              />
            </Field>
            <Field label="Short description" hint="Shown under the name on product cards.">
              <input name="subtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Fast-absorbing face oil" className={inputClass} />
            </Field>
            {brands && (
              <Field label="Brand" hint="The main filter in the shop.">
                <select name="brand" defaultValue={product ? product.brand : (brands[0]?.slug ?? "")} className={inputClass}>
                  <option value="">No brand</option>
                  {brands.map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Product type">
              <select name="category" defaultValue={product?.category ?? categories[0]?.slug ?? ""} className={inputClass}>
                {categories.length === 0 && <option value="">Create a product type first</option>}
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Size" hint="e.g. 30ML, 50G">
              <input name="size" value={size} onChange={(e) => setSize(e.target.value)} placeholder="30ML" className={inputClass} />
            </Field>
            <Field label="URL name" hint={`ivhu store link: /products/${slug || "…"}`}>
              <input
                name="slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                className={inputClass}
              />
            </Field>
          </div>
        </Panel>

        <Panel title="Pricing">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Price ($)">
              <input
                name="price"
                required
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="28.00"
                className={inputClass}
              />
            </Field>
            <Field label="Original price ($)" hint="Optional. Fill in to show the product as on sale.">
              <input name="compareAt" inputMode="decimal" value={compareAt} onChange={(e) => setCompareAt(e.target.value)} className={inputClass} />
            </Field>
          </div>
        </Panel>

        {variantsReady && (
          <VariantsEditor
            type={product?.variantType ?? ""}
            variants={product?.variants ?? []}
            basePrice={price}
            onCountChange={(count, total) => {
              setOptionCount(count);
              setOptionStock(total);
            }}
          />
        )}

        <Panel title="Product page content">
          <div className="space-y-4">
            <Field label="Description">
              <textarea name="description" rows={4} defaultValue={product?.description} className={inputClass} />
            </Field>
            <Field label="Key ingredients" hint="Separate with commas.">
              <input name="keyIngredients" defaultValue={product?.keyIngredients.join(", ")} placeholder="Marula oil, Vitamin E" className={inputClass} />
            </Field>
            <Field label="How to use">
              <textarea name="howToUse" rows={3} defaultValue={product?.howToUse} className={inputClass} />
            </Field>
          </div>
        </Panel>

        <Panel title="Illustration" description="Used whenever there's no photo. Pick a packaging shape and colours.">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Shape">
              <select
                name="shape"
                value={visual.shape}
                onChange={(e) => setVisual({ ...visual, shape: e.target.value as ProductShape })}
                className={inputClass}
              >
                {SHAPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Decoration">
              <select
                name="deco"
                value={visual.deco ?? "none"}
                onChange={(e) => setVisual({ ...visual, deco: e.target.value as ProductVisualStyle["deco"] })}
                className={inputClass}
              >
                <option value="none">None</option>
                <option value="pebbles">Pebbles</option>
                <option value="leaf">Leaf</option>
              </select>
            </Field>
            <div className="grid grid-cols-4 gap-2 sm:col-span-3">
              {(["bg", "body", "cap", "label"] as const).map((key) => (
                <label key={key} className="block text-xs text-stone">
                  {{ bg: "Background", body: "Bottle", cap: "Cap", label: "Label" }[key]}
                  <input
                    type="color"
                    name={`visual_${key}`}
                    value={visual[key]}
                    onChange={(e) => setVisual({ ...visual, [key]: e.target.value })}
                    className="mt-1 block h-11 w-full cursor-pointer rounded-xl bg-cream/70 p-1 ring-1 ring-black/5"
                  />
                </label>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <div className="space-y-3 xl:sticky xl:top-5 xl:self-start">
        <Panel title={galleryReady ? "Photos" : "Photo"}>
          <ImageUpload
            name="image"
            value={image}
            onChange={setImage}
            folder="products"
            label={galleryReady ? "Main photo" : ""}
            emptyHint="Portrait photos (4:5) look best"
          />
          {galleryReady && (
            <div className="mt-5">
              <p className="mb-2 text-sm">More photos</p>
              <GalleryUpload
                value={images}
                onChange={setImages}
                onMakeMain={(url) => {
                  // Swap: the chosen photo becomes main, the old main takes its place.
                  setImages(images.flatMap((u) => (u === url ? (image ? [image] : []) : [u])));
                  setImage(url);
                }}
              />
            </div>
          )}
        </Panel>

        {inventory && (
          <Panel title="Inventory">
            {optionCount > 0 ? (
              <div>
                <p className="text-sm">Units in stock</p>
                <p className="mt-1 font-serif text-4xl tabular-nums">{optionStock ?? "–"}</p>
                <p className="mt-1.5 text-xs text-stone">
                  Total of the {optionCount} options. Set each option&apos;s stock in the Options section.
                </p>
              </div>
            ) : (
              <Field
                label="Units in stock"
                hint={
                  stockCount === 0
                    ? "At 0 the product is hidden from the store until you restock it."
                    : "Goes down automatically when you record a sale. Leave empty if you haven't counted yet."
                }
              >
                <input
                  name="stock"
                  inputMode="numeric"
                  value={stock}
                  placeholder="Not counted yet"
                  onChange={(e) => setStock(e.target.value.replace(/[^0-9]/g, ""))}
                  className={`${inputClass} tabular-nums`}
                />
              </Field>
            )}
          </Panel>
        )}

        <Panel title="Visibility">
          <div className="flex flex-col gap-3">
            <Toggle name="published" label="Show in store" defaultChecked={product?.published ?? true} />
            {!inventory && <Toggle name="inStock" label="In stock" checked={inStock} onChange={setInStock} />}
            <Toggle name="bestSeller" label="Best seller" defaultChecked={product?.bestSeller ?? false} />
            <Toggle name="isNew" label="Mark as new" checked={isNew} onChange={setIsNew} />
          </div>
        </Panel>

        <Panel title="Preview">
          {/* Preview only: the add-to-bag button here does nothing. */}
          <CartProvider products={[]} freeShippingThreshold={0}>
            <div className="pointer-events-none">
              <ProductCard product={preview} />
            </div>
          </CartProvider>
        </Panel>

        <div className="space-y-3">
          <Notice state={state} />
          <div className="flex gap-2">
            <SubmitButton pending={pending} className="flex-1">
              {product ? "Save changes" : "Add product"}
            </SubmitButton>
            <Link href="/admin/products" className="inline-flex h-11 items-center rounded-full px-5 text-sm ring-1 ring-black/10 hover:bg-white">
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </form>
  );
}
