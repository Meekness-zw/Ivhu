"use client";

import { startTransition, useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteBrand, deleteCategory, saveBrand, saveCategory, type ActionState } from "@/app/admin/actions";
import type { Brand, Category } from "@/lib/types";
import { ImageUpload } from "./image-upload";
import { Field, inputClass, Notice, Panel, SubmitButton } from "./ui";

/** Brands and product types are managed the same way; only the wording differs. */
const KINDS = {
  brand: {
    singular: "brand",
    param: "brand",
    save: saveBrand,
    remove: deleteBrand,
    folder: "brands",
    imageLabel: "Logo or cover",
    namePlaceholder: "ivhu",
    blurbPlaceholder: "Botanical skincare by Ruth",
  },
  type: {
    singular: "product type",
    param: "type",
    save: saveCategory,
    remove: deleteCategory,
    folder: "categories",
    imageLabel: "Cover photo",
    namePlaceholder: "Serums & oils",
    blurbPlaceholder: "Concentrated botanicals",
  },
} as const;

type Kind = keyof typeof KINDS;
type Item = Brand | Category;

export function TaxonomyManager({ kind, items, counts }: { kind: Kind; items: Item[]; counts: Record<string, number> }) {
  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((item) => (
          <ItemCard key={item.slug} kind={kind} item={item} productCount={counts[item.slug] ?? 0} />
        ))}
      </div>
      <Panel title={`Add a ${KINDS[kind].singular}`}>
        <ItemForm kind={kind} nextPosition={items.length} />
      </Panel>
    </>
  );
}

function ItemCard({ kind, item, productCount }: { kind: Kind; item: Item; productCount: number }) {
  const k = KINDS[kind];
  const router = useRouter();
  const [deleting, startDelete] = useTransition();
  const [deleteState, setDeleteState] = useState<ActionState>(null);

  return (
    <Panel>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-lg tracking-tight">{item.name}</p>
          <p className="text-xs text-stone">
            {productCount} product{productCount === 1 ? "" : "s"} · /shop?{k.param}={item.slug}
          </p>
        </div>
        <button
          type="button"
          disabled={deleting}
          onClick={() => {
            if (!confirm(`Delete the “${item.name}” ${k.singular}?`)) return;
            startDelete(async () => {
              const res = await k.remove(item.slug);
              setDeleteState(res);
              if (res?.ok) router.refresh();
            });
          }}
          className="rounded-full px-3 py-1.5 text-sm text-[#8a3b22] hover:bg-[#f6dcd3] disabled:opacity-50"
        >
          {deleting ? "Deleting…" : "Delete"}
        </button>
      </div>
      <Notice state={deleteState} />
      <ItemForm kind={kind} item={item} />
    </Panel>
  );
}

function ItemForm({ kind, item, nextPosition = 0 }: { kind: Kind; item?: Item; nextPosition?: number }) {
  const k = KINDS[kind];
  const [state, action, pending] = useActionState(k.save, null);
  const [image, setImage] = useState<string | null>(item?.image ?? null);
  const [formKey, setFormKey] = useState(0);
  const [handled, setHandled] = useState(state);

  // After a successful "add", clear the form for the next one (edit forms keep their values).
  if (state !== handled) {
    setHandled(state);
    if (state?.ok && !item) {
      setFormKey((n) => n + 1);
      setImage(null);
    }
  }

  return (
    <form
      key={formKey}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="grid gap-4 sm:grid-cols-[160px_1fr]"
    >
      <input type="hidden" name="originalSlug" value={item?.slug ?? ""} />
      <ImageUpload name="image" value={image} onChange={setImage} folder={k.folder} label={k.imageLabel} aspect="aspect-square" />
      <div className="space-y-3">
        <Field label="Name">
          <input name="name" required defaultValue={item?.name} placeholder={k.namePlaceholder} className={inputClass} />
        </Field>
        <Field label="Short description">
          <input name="blurb" defaultValue={item?.blurb} placeholder={k.blurbPlaceholder} className={inputClass} />
        </Field>
        <Field label="Order" hint="Lower numbers show first.">
          <input name="position" type="number" defaultValue={item?.position ?? nextPosition} className={`${inputClass} max-w-28`} />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton pending={pending}>{item ? "Save" : `Add ${k.singular}`}</SubmitButton>
          <Notice state={state} />
        </div>
      </div>
    </form>
  );
}
