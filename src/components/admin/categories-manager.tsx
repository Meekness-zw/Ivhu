"use client";

import { startTransition, useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteCategory, saveCategory, type ActionState } from "@/app/admin/actions";
import type { Category } from "@/lib/types";
import { ImageUpload } from "./image-upload";
import { Field, inputClass, Notice, Panel, SubmitButton } from "./ui";

export function CategoriesManager({ categories, counts }: { categories: Category[]; counts: Record<string, number> }) {
  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        {categories.map((c) => (
          <CategoryCard key={c.slug} category={c} productCount={counts[c.slug] ?? 0} />
        ))}
      </div>
      <Panel title="Add a category">
        <CategoryForm nextPosition={categories.length} />
      </Panel>
    </>
  );
}

function CategoryCard({ category, productCount }: { category: Category; productCount: number }) {
  const router = useRouter();
  const [deleting, startDelete] = useTransition();
  const [deleteState, setDeleteState] = useState<ActionState>(null);

  return (
    <Panel>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-lg tracking-tight">{category.name}</p>
          <p className="text-xs text-stone">
            {productCount} product{productCount === 1 ? "" : "s"} · /shop?category={category.slug}
          </p>
        </div>
        <button
          type="button"
          disabled={deleting}
          onClick={() => {
            if (!confirm(`Delete the “${category.name}” category?`)) return;
            startDelete(async () => {
              const res = await deleteCategory(category.slug);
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
      <CategoryForm category={category} />
    </Panel>
  );
}

function CategoryForm({ category, nextPosition = 0 }: { category?: Category; nextPosition?: number }) {
  const [state, action, pending] = useActionState(saveCategory, null);
  const [image, setImage] = useState<string | null>(category?.image ?? null);
  const [formKey, setFormKey] = useState(0);
  const [handled, setHandled] = useState(state);

  // After a successful "add", clear the form for the next one (edit forms keep their values).
  if (state !== handled) {
    setHandled(state);
    if (state?.ok && !category) {
      setFormKey((k) => k + 1);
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
      <input type="hidden" name="originalSlug" value={category?.slug ?? ""} />
      <ImageUpload name="image" value={image} onChange={setImage} folder="categories" label="Cover photo" aspect="aspect-square" />
      <div className="space-y-3">
        <Field label="Name">
          <input name="name" required defaultValue={category?.name} placeholder="Serums & oils" className={inputClass} />
        </Field>
        <Field label="Short description">
          <input name="blurb" defaultValue={category?.blurb} placeholder="Concentrated botanicals" className={inputClass} />
        </Field>
        <Field label="Order" hint="Lower numbers show first.">
          <input name="position" type="number" defaultValue={category?.position ?? nextPosition} className={`${inputClass} max-w-28`} />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton pending={pending}>{category ? "Save" : "Add category"}</SubmitButton>
          <Notice state={state} />
        </div>
      </div>
    </form>
  );
}
