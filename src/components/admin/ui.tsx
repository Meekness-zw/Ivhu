"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-2xl bg-cream/70 px-4 py-3 text-sm ring-1 ring-black/5 outline-none transition placeholder:text-stone focus:bg-white focus:ring-2 focus:ring-sage-deep/40";

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-4xl tracking-[-0.03em]">{title}</h1>
        {description && <p className="mt-1 max-w-xl text-ink-soft">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, description, children, className = "" }: { title?: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[28px] bg-white p-5 ring-1 ring-black/[0.04] sm:p-7 ${className}`}>
      {title && <h2 className="text-lg tracking-tight">{title}</h2>}
      {description && <p className="mt-0.5 text-sm text-stone">{description}</p>}
      <div className={title || description ? "mt-5" : ""}>{children}</div>
    </section>
  );
}

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-stone">{hint}</span>}
    </label>
  );
}

export function SubmitButton({
  children,
  pendingText = "Saving…",
  className = "",
  pending: pendingOverride,
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
  /** Pass when the form submits via onSubmit instead of the action prop. */
  pending?: boolean;
}) {
  const status = useFormStatus();
  const pending = pendingOverride ?? status.pending;
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm text-white transition hover:bg-ink-soft disabled:opacity-60 ${className}`}
    >
      {pending && <Spinner />}
      {pending ? pendingText : children}
    </button>
  );
}

export function Spinner() {
  return <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />;
}

export function Notice({ state }: { state: { ok: boolean; message?: string } | null }) {
  if (!state?.message) return null;
  return (
    <p
      role="status"
      className={`animate-fade-in rounded-2xl px-4 py-3 text-sm ${state.ok ? "bg-sage text-sage-deep" : "bg-[#f6dcd3] text-[#8a3b22]"}`}
    >
      {state.message}
    </p>
  );
}

/** Checkbox styled as a switch. Works inside forms (name/defaultChecked) or controlled (checked/onChange). */
export function Toggle({
  label,
  name,
  defaultChecked,
  checked,
  onChange,
  disabled,
  hideLabel,
}: {
  label: string;
  name?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (value: boolean) => void;
  disabled?: boolean;
  hideLabel?: boolean;
}) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2.5 text-sm ${disabled ? "opacity-50" : ""}`}>
      <span className="relative inline-flex">
        <input
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.checked)}
          className="peer sr-only"
        />
        <span className="h-6 w-10 rounded-full bg-sand transition peer-checked:bg-sage-deep peer-focus-visible:ring-2 peer-focus-visible:ring-sage-deep/40" />
        <span className="absolute top-1 left-1 size-4 rounded-full bg-white shadow-sm transition peer-checked:translate-x-4" />
      </span>
      <span className={hideLabel ? "sr-only" : ""}>{label}</span>
    </label>
  );
}
