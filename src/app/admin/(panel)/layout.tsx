import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNav, AdminNavFallback } from "@/components/admin/admin-nav";
import { LogoMark } from "@/components/logo";
import { logout } from "../actions";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · ivhu admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-3 p-3 sm:p-5 lg:flex-row">
      <aside className="flex flex-col gap-4 rounded-[28px] bg-white p-3 ring-1 ring-black/[0.04] lg:sticky lg:top-5 lg:h-[calc(100vh-2.5rem)] lg:w-60 lg:shrink-0 lg:p-4">
        <div className="flex items-center justify-between gap-3 px-1 lg:flex-col lg:items-start">
          <Link href="/admin" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="leading-none">
              <span className="block font-serif text-2xl">ivhu</span>
              <span className="text-[10px] tracking-[0.2em] text-stone uppercase">Admin</span>
            </span>
          </Link>
        </div>
        <Suspense fallback={<AdminNavFallback />}>
          <AdminNav />
        </Suspense>
        <div className="flex gap-2 lg:mt-auto lg:flex-col">
          <Link
            href="/"
            target="_blank"
            className="flex-1 rounded-full px-4 py-2.5 text-center text-sm ring-1 ring-black/10 transition hover:bg-cream lg:text-left"
          >
            View store ↗
          </Link>
          <form action={logout} className="flex-1">
            <button className="w-full rounded-full px-4 py-2.5 text-sm text-stone transition hover:bg-cream hover:text-ink lg:text-left">
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 space-y-3 pb-10">{children}</main>
    </div>
  );
}
