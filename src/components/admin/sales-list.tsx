"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteSale } from "@/app/admin/actions";
import { formatPrice } from "@/lib/format";
import type { Sale } from "@/lib/types";
import { inputClass } from "./ui";

/** "2026-12" → "December 2026" */
export function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

function dayLabel(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** Month picker and export button. Changing the month reloads the page for that month. */
export function SalesToolbar({ month, months }: { month: string; months: string[] }) {
  const router = useRouter();
  const exportHref = `/admin/sales/export?month=${month || "all"}`;
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <select
        value={month}
        onChange={(e) => router.push(e.target.value ? `/admin/sales?month=${e.target.value}` : "/admin/sales?month=all")}
        aria-label="Show sales for"
        className={`${inputClass} bg-white sm:max-w-[240px]`}
      >
        <option value="">All time</option>
        {months.map((m) => (
          <option key={m} value={m}>
            {monthLabel(m)}
          </option>
        ))}
      </select>
      <a
        href={exportHref}
        download
        className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm ring-1 ring-black/10 transition hover:bg-mist hover:text-moss"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
        </svg>
        Export {month ? monthLabel(month) : "all sales"} (CSV)
      </a>
    </div>
  );
}

export function SalesTable({ sales }: { sales: Sale[] }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function remove(sale: Sale) {
    if (!confirm(`Delete this ${formatPrice(sale.total)} sale from ${dayLabel(sale.soldOn)}? Its units go back into stock.`)) return;
    setBusy(sale.id);
    startTransition(async () => {
      const res = await deleteSale(sale.id);
      setMessage({ ok: !!res?.ok, text: res?.message ?? "Couldn't delete the sale." });
      setBusy(null);
      router.refresh();
    });
  }

  if (!sales.length) {
    return <p className="py-16 text-center text-stone">No sales recorded for this period yet.</p>;
  }

  return (
    <>
      {message && (
        <p role="status" className={`animate-fade-in mb-3 px-1 text-sm ${message.ok ? "text-moss" : "text-[#8a3b22]"}`}>
          {message.text}
        </p>
      )}
      <div className="-mx-3 overflow-x-auto sm:mx-0">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="text-xs whitespace-nowrap text-stone">
            <tr className="border-b border-black/5">
              <th className="py-3 pr-4 pl-4 font-normal">Date</th>
              <th className="px-4 py-3 font-normal">Products</th>
              <th className="px-4 py-3 font-normal">Customer</th>
              <th className="px-4 py-3 font-normal">Sold through</th>
              <th className="px-4 py-3 text-right font-normal">Total</th>
              <th className="py-3 pr-4 pl-4 font-normal" />
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {sales.map((s) => (
              <tr key={s.id} className={`align-top transition ${busy === s.id ? "opacity-40" : ""}`}>
                <td className="py-4 pr-4 pl-4 whitespace-nowrap tabular-nums">{dayLabel(s.soldOn)}</td>
                <td className="px-4 py-4">
                  <ul className="space-y-0.5">
                    {s.items.map((i, n) => (
                      <li key={n}>
                        <span className="text-stone tabular-nums">{i.quantity} ×</span> {i.productName}
                        {i.brandName && <span className="text-xs text-stone"> · {i.brandName}</span>}
                      </li>
                    ))}
                  </ul>
                  {s.notes && <p className="mt-1 text-xs text-stone italic">{s.notes}</p>}
                </td>
                <td className="px-4 py-4">{s.customer || <span className="text-stone">–</span>}</td>
                <td className="px-4 py-4 whitespace-nowrap">
                  {s.channel || "–"}
                  {s.payment && <span className="block text-xs text-stone">{s.payment}</span>}
                </td>
                <td className="px-4 py-4 text-right tabular-nums">{formatPrice(s.total)}</td>
                <td className="py-3 pr-4 pl-4 text-right">
                  <button
                    onClick={() => remove(s)}
                    disabled={busy === s.id}
                    className="rounded-full px-3 py-2 text-[#8a3b22] transition hover:bg-[#f6dcd3]"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
