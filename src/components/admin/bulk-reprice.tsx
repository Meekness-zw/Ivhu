"use client";

import { useActionState } from "react";
import { bulkReprice } from "@/app/admin/actions";
import type { Category } from "@/lib/types";
import { Field, inputClass, Notice, Panel, SubmitButton } from "./ui";

export function BulkReprice({ categories }: { categories: Category[] }) {
  const [state, action] = useActionState(bulkReprice, null);

  return (
    <Panel title="Bulk price change" description="Raise or lower many prices at once. For example, 10 for +10% or -15 for a 15% sale.">
      <form
        action={action}
        onSubmit={(e) => {
          const fd = new FormData(e.currentTarget);
          const which = fd.get("category") ? `every product in this category` : "every product";
          if (!confirm(`Change the price of ${which} by ${fd.get("percent")}%?`)) e.preventDefault();
        }}
        className="grid gap-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
      >
        <Field label="Change by (%)">
          <input name="percent" type="number" step="0.1" required placeholder="10" className={inputClass} />
        </Field>
        <Field label="Apply to">
          <select name="category" className={inputClass} defaultValue="">
            <option value="">All products</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Round to">
          <select name="ending" className={inputClass} defaultValue="">
            <option value="">Exact cents</option>
            <option value="00">Whole dollars ($24.00)</option>
            <option value="99">.99 endings ($23.99)</option>
          </select>
        </Field>
        <SubmitButton pendingText="Updating…">Apply</SubmitButton>
      </form>
      <div className="mt-4">
        <Notice state={state} />
      </div>
    </Panel>
  );
}
