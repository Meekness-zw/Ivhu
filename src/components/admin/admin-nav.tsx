"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/sales", label: "Sales" },
  { href: "/admin/brands", label: "Brands" },
  { href: "/admin/categories", label: "Product types" },
  { href: "/admin/homepage", label: "Homepage & settings" },
];

export function AdminNav() {
  const pathname = usePathname();
  return <NavList isActive={(href, exact) => (exact ? pathname === href : pathname.startsWith(href))} />;
}

/** Static version used while the current path is resolving. */
export function AdminNavFallback() {
  return <NavList isActive={() => false} />;
}

function NavList({ isActive }: { isActive: (href: string, exact?: boolean) => boolean }) {
  return (
    <nav className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col">
      {links.map((l) => {
        const active = isActive(l.href, l.exact);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`shrink-0 rounded-full px-4 py-2.5 text-sm transition ${
              active ? "bg-moss text-white" : "text-ink-soft hover:bg-mist hover:text-ink"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
