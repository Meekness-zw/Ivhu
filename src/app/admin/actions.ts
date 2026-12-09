"use server";

import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { updateTag } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { CATALOG_TAG, CONTENT_TAG, fetchContent, isMissingTable, productToRow } from "@/lib/data";
import { db, isSupabaseConfigured, MEDIA_BUCKET } from "@/lib/supabase";
import { createSessionToken, safeEqual, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";
import { defaultContent, seedBrands, seedCategories, seedProducts, slugify } from "@/lib/products";
import type { Product, ProductShape, SiteContent } from "@/lib/types";

export type ActionState = { ok: boolean; message?: string } | null;

const fail = (message: string): ActionState => ({ ok: false, message });

async function guard() {
  if (!(await isAdmin())) throw new Error("Your session has expired. Please sign in again.");
  if (!isSupabaseConfigured()) throw new Error("Connect Supabase first (see the setup steps on the dashboard).");
}

/** Wraps an action body so thrown errors come back as a friendly message. */
async function run(fn: () => Promise<ActionState>): Promise<ActionState> {
  try {
    await guard();
    return await fn();
  } catch (e) {
    unstable_rethrow(e); // let redirect() through
    return fail(e instanceof Error ? e.message : "Something went wrong.");
  }
}

/* ---------------------------------- auth ---------------------------------- */

export async function login(_: ActionState, formData: FormData): Promise<ActionState> {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || (process.env.ADMIN_SESSION_SECRET?.length ?? 0) < 32) {
    return fail("Admin login isn't set up yet. Add ADMIN_PASSWORD and ADMIN_SESSION_SECRET to .env.local.");
  }
  const password = String(formData.get("password") ?? "");
  if (!safeEqual(password, expected)) {
    await new Promise((r) => setTimeout(r, 700)); // slow down guessing
    return fail("That password isn't right.");
  }
  (await cookies()).set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

/* -------------------------------- products -------------------------------- */

const SHAPES: ProductShape[] = ["pump", "dropper", "jar", "tube"];
const HEX = /^#[0-9a-f]{6}$/i;

function str(fd: FormData, key: string, max = 2000) {
  return String(fd.get(key) ?? "").trim().slice(0, max);
}

function money(raw: string) {
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN;
}

export async function saveProduct(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    const id = str(fd, "id");
    const name = str(fd, "name", 120);
    if (!name) return fail("Give the product a name.");
    const slug = slugify(str(fd, "slug") || name);
    if (!slug) return fail("The URL name can only use letters and numbers.");

    const price = money(str(fd, "price"));
    if (price === null || Number.isNaN(price)) return fail("Enter a valid price.");
    const compareAt = money(str(fd, "compareAt"));
    if (Number.isNaN(compareAt)) return fail("Enter a valid original price, or leave it empty.");
    if (compareAt !== null && compareAt <= price) return fail("The original price should be higher than the price.");

    const shape = str(fd, "shape") as ProductShape;
    const colours = ["bg", "body", "cap", "label"].map((k) => str(fd, `visual_${k}`));
    if (!SHAPES.includes(shape) || colours.some((c) => !HEX.test(c))) return fail("Check the illustration settings.");
    const deco = str(fd, "deco");

    const product: Omit<Product, "id"> = {
      slug,
      name,
      subtitle: str(fd, "subtitle", 160),
      brand: str(fd, "brand"),
      category: str(fd, "category"),
      size: str(fd, "size", 30).toUpperCase(),
      price,
      compareAt,
      bestSeller: fd.get("bestSeller") === "on",
      isNew: fd.get("isNew") === "on",
      published: fd.get("published") === "on",
      inStock: fd.get("inStock") === "on",
      description: str(fd, "description", 4000),
      keyIngredients: str(fd, "keyIngredients")
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20),
      howToUse: str(fd, "howToUse", 2000),
      image: str(fd, "image") || null,
      visual: {
        shape,
        bg: colours[0],
        body: colours[1],
        cap: colours[2],
        label: colours[3],
        deco: deco === "leaf" || deco === "pebbles" ? deco : "none",
      },
      position: Number(str(fd, "position")) || 0,
    };

    // The form only sends a brand once the brands table exists (migration 002),
    // and a stock count once inventory is set up (migration 003).
    const { brand, ...rest } = productToRow(product);
    const row: Record<string, unknown> = { ...rest, ...(fd.has("brand") ? { brand } : {}), updated_at: new Date().toISOString() };
    // Options (sizes, colours...) are sent once the variants update has been run (migration 004).
    const variants = fd.has("variants") ? parseVariants(str(fd, "variants", 50_000)) : null;
    if (variants && "error" in variants) return fail(variants.error);
    if (variants) row.variant_type = variants.list.length ? str(fd, "variantType", 30) || "Option" : "";

    // Extra photos are sent once the gallery update has been run (migration 005).
    if (fd.has("images")) {
      let images: unknown;
      try {
        images = JSON.parse(str(fd, "images", 20_000) || "[]");
      } catch {
        return fail("Couldn't read the photos. Please try again.");
      }
      const main = str(fd, "image");
      row.images = [
        ...new Set(
          (Array.isArray(images) ? images : [])
            .map((u) => String(u).trim())
            .filter((u) => /^https:\/\/\S+$/.test(u) && u.length < 600 && u !== main),
        ),
      ].slice(0, 12);
    }

    if (fd.has("stock") && !variants?.list.length) {
      const stock = parseStock(str(fd, "stock"));
      if (Number.isNaN(stock)) return fail("Enter the units in stock as a whole number, or leave it empty.");
      row.stock = stock;
      row.in_stock = stock === null ? true : stock > 0;
    }

    let productId = id;
    if (id) {
      const { data: before } = await db().from("products").select("slug").eq("id", id).maybeSingle();
      const { error } = await db().from("products").update(row).eq("id", id);
      if (error) return fail(friendlyDbError(error.message));
      // Keep homepage hero slides pointing at the product if its URL name changed.
      if (before && before.slug !== slug) await renameSlugInContent(before.slug, slug);
    } else {
      const { data, error } = await db().from("products").insert(row).select("id").single();
      if (error) return fail(friendlyDbError(error.message));
      productId = data.id;
    }

    if (variants) {
      const problem = await saveVariants(productId, variants.list);
      if (problem) return fail(problem);
    }

    updateTag(CATALOG_TAG);
    redirect(`/admin/products?saved=${encodeURIComponent(name)}`);
  });
}

export async function deleteProduct(id: string): Promise<ActionState> {
  return run(async () => {
    const { error } = await db().from("products").delete().eq("id", id);
    if (error) return fail(error.message);
    updateTag(CATALOG_TAG);
    return { ok: true, message: "Product deleted." };
  });
}

type VariantInput = { id?: string; name: string; swatch: string | null; price: number | null; stock: number | null };

/** Reads the options list sent by the product form as JSON. */
function parseVariants(raw: string): { list: VariantInput[] } | { error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw || "[]");
  } catch {
    return { error: "Couldn't read the options. Please try again." };
  }
  if (!Array.isArray(parsed)) return { error: "Couldn't read the options. Please try again." };
  const list: VariantInput[] = [];
  const seen = new Set<string>();
  for (const v of parsed.slice(0, 60) as Record<string, unknown>[]) {
    const name = String(v?.name ?? "").trim().slice(0, 60);
    if (!name) continue; // empty rows are ignored
    if (seen.has(name.toLowerCase())) return { error: `"${name}" is listed twice in the options.` };
    seen.add(name.toLowerCase());
    const swatch = String(v.swatch ?? "").trim();
    const price = money(String(v.price ?? "").trim());
    if (Number.isNaN(price)) return { error: `Check the price of "${name}".` };
    const stock = parseStock(String(v.stock ?? "").trim());
    if (Number.isNaN(stock)) return { error: `Stock for "${name}" must be a whole number, or empty.` };
    const id = String(v.id ?? "");
    list.push({ id: UUID.test(id) ? id : undefined, name, swatch: HEX.test(swatch) ? swatch.toLowerCase() : null, price, stock });
  }
  return { list };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Replace a product's options with the list from the form, then update the product's total stock. */
async function saveVariants(productId: string, list: VariantInput[]): Promise<string | null> {
  const { data: existing, error } = await db().from("product_variants").select("id").eq("product_id", productId);
  if (error) return friendlyDbError(error.message);
  const keep = new Set(list.flatMap((v) => (v.id ? [v.id] : [])));
  const removed = (existing ?? []).map((v) => v.id as string).filter((vid) => !keep.has(vid));
  if (removed.length) {
    const { error: delErr } = await db().from("product_variants").delete().in("id", removed);
    if (delErr) return friendlyDbError(delErr.message);
  }
  const rows = list.map((v, position) => ({ product_id: productId, name: v.name, swatch: v.swatch, price: v.price, stock: v.stock, position }));
  const results = await Promise.all([
    ...list.flatMap((v, i) => (v.id ? [db().from("product_variants").update(rows[i]).eq("id", v.id).eq("product_id", productId)] : [])),
    ...(() => {
      const fresh = rows.filter((_, i) => !list[i].id);
      return fresh.length ? [db().from("product_variants").insert(fresh)] : [];
    })(),
  ]);
  const failed = results.find((r) => r.error);
  if (failed?.error) return friendlyDbError(failed.error.message);
  if (list.length) {
    const { error: syncErr } = await db().rpc("sync_product_stock", { p_id: productId });
    if (syncErr) return friendlyDbError(syncErr.message);
  }
  return null;
}

/** Inline stock edit for one option, from the inventory page. */
export async function updateVariantStock(variantId: string, stock: number | null): Promise<ActionState> {
  return run(async () => {
    const value = stock === null ? null : parseStock(String(stock));
    if (Number.isNaN(value)) return fail("Stock must be a whole number.");
    const { data, error } = await db().from("product_variants").update({ stock: value }).eq("id", variantId).select("product_id").single();
    if (error) return fail(friendlyDbError(error.message));
    const { error: syncErr } = await db().rpc("sync_product_stock", { p_id: data.product_id });
    if (syncErr) return fail(friendlyDbError(syncErr.message));
    updateTag(CATALOG_TAG);
    return { ok: true, message: "Saved" };
  });
}

type QuickPatch = Partial<Pick<Product, "price" | "published" | "inStock" | "bestSeller" | "isNew" | "brand" | "stock">>;

/** "" = not counted (null), a whole number >= 0, or NaN when invalid. */
function parseStock(raw: string): number | null {
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= 1_000_000 ? n : NaN;
}

/** Inline edits from the products table (reprice, toggles). */
export async function updateProductQuick(id: string, patch: QuickPatch): Promise<ActionState> {
  return run(async () => {
    const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.price !== undefined) {
      const price = money(String(patch.price));
      if (price === null || Number.isNaN(price)) return fail("Enter a valid price.");
      row.price = price;
    }
    if (patch.published !== undefined) row.published = !!patch.published;
    if (patch.inStock !== undefined) row.in_stock = !!patch.inStock;
    if (patch.bestSeller !== undefined) row.best_seller = !!patch.bestSeller;
    if (patch.isNew !== undefined) row.is_new = !!patch.isNew;
    if (patch.brand !== undefined) row.brand = slugify(String(patch.brand)) || null;
    if (patch.stock !== undefined) {
      const stock = patch.stock === null ? null : parseStock(String(patch.stock));
      if (Number.isNaN(stock)) return fail("Stock must be a whole number.");
      row.stock = stock;
      // At 0 the product disappears from the store; restocking brings it back.
      row.in_stock = stock === null ? true : stock > 0;
    }

    const { error } = await db().from("products").update(row).eq("id", id);
    if (error) return fail(friendlyDbError(error.message));
    updateTag(CATALOG_TAG);
    return { ok: true, message: "Saved" };
  });
}

/** Raise or lower many prices at once by a percentage. */
export async function bulkReprice(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    const percent = Number(str(fd, "percent"));
    if (!Number.isFinite(percent) || percent === 0 || percent <= -90 || percent > 500) {
      return fail("Enter a percentage between -90 and 500 (not 0).");
    }
    const category = str(fd, "category");
    const brand = str(fd, "brand");
    const ending = str(fd, "ending"); // "", "00" or "99"

    let query = db().from("products").select("id, price");
    if (category) query = query.eq("category", category);
    if (brand) query = query.eq("brand", brand);
    const { data, error } = await query;
    if (error) return fail(error.message);
    if (!data?.length) return fail("No products matched.");

    const results = await Promise.all(
      data.map((p) => {
        let next = Number(p.price) * (1 + percent / 100);
        if (ending === "00") next = Math.round(next);
        else if (ending === "99") next = Math.max(0.99, Math.round(next) - 0.01);
        next = Math.max(0, Math.round(next * 100) / 100);
        return db().from("products").update({ price: next, updated_at: new Date().toISOString() }).eq("id", p.id);
      }),
    );
    const failed = results.filter((r) => r.error).length;
    updateTag(CATALOG_TAG);
    return failed
      ? fail(`Updated ${data.length - failed} products, ${failed} failed.`)
      : { ok: true, message: `Updated ${data.length} product prices by ${percent > 0 ? "+" : ""}${percent}%.` };
  });
}

/* ---------------------------------- sales --------------------------------- */

export type SaleInput = {
  soldOn: string;
  channel: string;
  customer: string;
  payment: string;
  notes: string;
  items: { productId: string; variantId?: string | null; quantity: number; unitPrice: number }[];
};

/** Record a sale made off the site. Takes the units out of stock in the same step. */
export async function recordSale(input: SaleInput): Promise<ActionState> {
  return run(async () => {
    const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
    const soldOn = clean(input.soldOn, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(soldOn)) return fail("Pick the date of the sale.");
    if (soldOn > new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)) return fail("The sale date can't be in the future.");

    const items = (input.items ?? []).slice(0, 100).map((i) => ({
      product_id: clean(i.productId, 64),
      variant_id: clean(i.variantId, 64) || null,
      quantity: Number(i.quantity),
      unit_price: Math.round(Number(i.unitPrice) * 100) / 100,
    }));
    if (!items.length) return fail("Add at least one product to the sale.");
    if (items.some((i) => !i.product_id)) return fail("Pick a product on every line.");
    if (items.some((i) => !Number.isInteger(i.quantity) || i.quantity < 1)) return fail("Quantities must be whole numbers of at least 1.");
    if (items.some((i) => !Number.isFinite(i.unit_price) || i.unit_price < 0)) return fail("Check the prices.");

    const { error } = await db().rpc("record_sale", {
      p_sale: {
        sold_on: soldOn,
        channel: clean(input.channel, 40),
        customer: clean(input.customer, 120),
        payment: clean(input.payment, 40),
        notes: clean(input.notes, 500),
      },
      p_items: items,
    });
    if (error) return fail(saleError(error.message));

    updateTag(CATALOG_TAG); // stock changed: sold-out products leave the store
    redirect(`/admin/sales?month=${soldOn.slice(0, 7)}&recorded=1`);
  });
}

/** Delete a sale recorded by mistake. Its units go back into stock. */
export async function deleteSale(id: string): Promise<ActionState> {
  return run(async () => {
    const { error } = await db().rpc("delete_sale", { p_id: id });
    if (error) return fail(saleError(error.message));
    updateTag(CATALOG_TAG);
    return { ok: true, message: "Sale deleted and stock put back." };
  });
}

function saleError(message: string) {
  if (/variant_id/.test(message) && /could not find|does not exist|schema cache/i.test(message)) {
    return "Options aren't set up in the database yet. Run supabase/migrations/004_variants.sql in the Supabase SQL Editor.";
  }
  if (/record_sale|delete_sale/.test(message) && /could not find|does not exist|schema cache/i.test(message)) {
    return "Sales aren't set up in the database yet. Run supabase/migrations/003_inventory_sales.sql in the Supabase SQL Editor.";
  }
  return message;
}

/* ------------------------- brands & product types ------------------------- */
// Both live in tables with the same columns: brands, and categories (shown as "product types").

type Taxonomy = "brands" | "categories";
const TAXONOMY = {
  brands: { label: "Brand", column: "brand" },
  categories: { label: "Product type", column: "category" },
} as const;

async function saveTaxon(table: Taxonomy, fd: FormData): Promise<ActionState> {
  const { label } = TAXONOMY[table];
  const original = str(fd, "originalSlug");
  const name = str(fd, "name", 80);
  if (!name) return fail(`Give the ${label.toLowerCase()} a name.`);
  const row = {
    name,
    blurb: str(fd, "blurb", 160),
    image_url: str(fd, "image") || null,
    position: Number(str(fd, "position")) || 0,
  };

  if (original) {
    const { error } = await db().from(table).update(row).eq("slug", original);
    if (error) return fail(friendlyDbError(error.message));
  } else {
    const slug = slugify(name);
    if (!slug) return fail("The name needs at least one letter or number.");
    const { error } = await db().from(table).insert({ ...row, slug });
    if (error) return fail(friendlyDbError(error.message));
  }
  updateTag(CATALOG_TAG);
  return { ok: true, message: original ? `${label} saved.` : `${label} added.` };
}

async function deleteTaxon(table: Taxonomy, slug: string): Promise<ActionState> {
  const { label, column } = TAXONOMY[table];
  const { count } = await db().from("products").select("id", { count: "exact", head: true }).eq(column, slug);
  if (count) return fail(`Move or delete the ${count} product(s) in this ${label.toLowerCase()} first.`);
  const { error } = await db().from(table).delete().eq("slug", slug);
  if (error) return fail(friendlyDbError(error.message));
  updateTag(CATALOG_TAG);
  return { ok: true, message: `${label} deleted.` };
}

export async function saveCategory(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => saveTaxon("categories", fd));
}

export async function deleteCategory(slug: string): Promise<ActionState> {
  return run(() => deleteTaxon("categories", slug));
}

export async function saveBrand(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(() => saveTaxon("brands", fd));
}

export async function deleteBrand(slug: string): Promise<ActionState> {
  return run(() => deleteTaxon("brands", slug));
}

/* --------------------------------- content -------------------------------- */

export async function saveContent(_: ActionState, fd: FormData): Promise<ActionState> {
  return run(async () => {
    let parsed: SiteContent;
    try {
      parsed = JSON.parse(String(fd.get("payload") ?? ""));
    } catch {
      return fail("Couldn't read the form. Please try again.");
    }
    const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
    const threshold = Number(parsed.freeShippingThreshold);

    const value: SiteContent = {
      hero: {
        eyebrow: clean(parsed.hero?.eyebrow, 60),
        headline: clean(parsed.hero?.headline, 120) || defaultContent.hero.headline,
        subtext: clean(parsed.hero?.subtext, 240),
        slides: (parsed.hero?.slides ?? [])
          .filter((s) => s && s.productSlug)
          .slice(0, 6)
          .map((s) => ({
            productSlug: clean(s.productSlug, 100),
            image: clean(s.image, 600) || null,
            blurb: clean(s.blurb, 200),
            type: clean(s.type, 40),
            usedFor: clean(s.usedFor, 40),
          })),
      },
      freeShippingThreshold: Number.isFinite(threshold) && threshold >= 0 ? Math.round(threshold * 100) / 100 : 50,
    };
    if (!value.hero.slides.length) return fail("Add at least one hero slide.");

    const { error } = await db()
      .from("site_content")
      .upsert({ key: "site", value, updated_at: new Date().toISOString() });
    if (error) return fail(error.message);
    updateTag(CONTENT_TAG);
    return { ok: true, message: "Homepage updated. It's live now." };
  });
}

async function renameSlugInContent(from: string, to: string) {
  const content = await fetchContent();
  if (!content.hero.slides.some((s) => s.productSlug === from)) return;
  content.hero.slides = content.hero.slides.map((s) => (s.productSlug === from ? { ...s, productSlug: to } : s));
  await db().from("site_content").upsert({ key: "site", value: content, updated_at: new Date().toISOString() });
  updateTag(CONTENT_TAG);
}

/* --------------------------------- uploads -------------------------------- */

const MAX_UPLOAD = 5 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export async function uploadImage(fd: FormData): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  try {
    await guard();
    const file = fd.get("file");
    const folder = String(fd.get("folder") ?? "misc").replace(/[^a-z-]/g, "") || "misc";
    if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose an image." };
    const ext = TYPES[file.type];
    if (!ext) return { ok: false, message: "Use a JPG, PNG, WebP or AVIF image." };
    if (file.size > MAX_UPLOAD) return { ok: false, message: "Images must be under 5 MB." };

    const path = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await db()
      .storage.from(MEDIA_BUCKET)
      .upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
    if (error) return { ok: false, message: error.message };
    const { data } = db().storage.from(MEDIA_BUCKET).getPublicUrl(path);
    return { ok: true, url: data.publicUrl };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Upload failed." };
  }
}

/* --------------------------------- starter -------------------------------- */

export async function importStarterCatalog(): Promise<ActionState> {
  return run(async () => {
    // Brands need migration 002; without it, import the products without a brand.
    const { error: brandErr } = await db()
      .from("brands")
      .upsert(
        seedBrands.map((b) => ({ slug: b.slug, name: b.name, blurb: b.blurb, position: b.position })),
        { onConflict: "slug", ignoreDuplicates: true },
      );
    const hasBrands = !isMissingTable(brandErr);
    if (brandErr && hasBrands) return fail(brandErr.message);

    const { error: catErr } = await db()
      .from("categories")
      .upsert(
        seedCategories.map((c) => ({ slug: c.slug, name: c.name, blurb: c.blurb, position: c.position })),
        { onConflict: "slug", ignoreDuplicates: true },
      );
    if (catErr) return fail(catErr.message);

    const { error: prodErr } = await db()
      .from("products")
      .upsert(
        seedProducts.map((p) => {
          const { brand, ...row } = productToRow(p);
          return hasBrands ? { ...row, brand } : row;
        }),
        { onConflict: "slug", ignoreDuplicates: true },
      );
    if (prodErr) return fail(prodErr.message);

    const { data: existing } = await db().from("site_content").select("key").eq("key", "site").maybeSingle();
    if (!existing) await db().from("site_content").insert({ key: "site", value: defaultContent });

    updateTag(CATALOG_TAG);
    updateTag(CONTENT_TAG);
    return { ok: true, message: "Starter catalog imported." };
  });
}

function friendlyDbError(message: string) {
  if (message.includes("duplicate key") && message.includes("slug")) {
    return "Another item already uses that URL name. Change the name or URL name.";
  }
  if (/brands|'brand' column/.test(message) && /schema cache|does not exist/.test(message)) {
    return "Brands aren't set up in the database yet. Run supabase/migrations/002_brands.sql in the Supabase SQL Editor.";
  }
  if (/'images' column/.test(message) && /schema cache|does not exist/.test(message)) {
    return "More photos aren't set up in the database yet. Run supabase/migrations/005_product_gallery.sql in the Supabase SQL Editor.";
  }
  if (/product_variants|variant_type|sync_product_stock/.test(message) && /schema cache|does not exist|could not find/i.test(message)) {
    return "Options aren't set up in the database yet. Run supabase/migrations/004_variants.sql in the Supabase SQL Editor.";
  }
  if (/'stock' column/.test(message) && /schema cache|does not exist/.test(message)) {
    return "Inventory isn't set up in the database yet. Run supabase/migrations/003_inventory_sales.sql in the Supabase SQL Editor.";
  }
  if (message.includes("violates foreign key")) return "Pick a brand and product type that exist.";
  return message;
}
