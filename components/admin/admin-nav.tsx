"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, Banknote, FolderTree, History, LayoutDashboard, Receipt, Settings, Star, Users } from "lucide-react";

const items = [
  { href: "/admin", label: "Overview", Icon: LayoutDashboard, exact: true },
  { href: "/admin/resources", label: "Resources", Icon: BookOpen },
  { href: "/admin/taxonomy", label: "Groups & grades", Icon: FolderTree },
  { href: "/admin/orders", label: "Orders", Icon: Receipt },
  { href: "/admin/payments", label: "Payments", Icon: Banknote },
  { href: "/admin/users", label: "Users", Icon: Users },
  { href: "/admin/reports", label: "Reports", Icon: BarChart3 },
  { href: "/admin/reviews", label: "Reviews", Icon: Star },
  { href: "/admin/audit", label: "Activity log", Icon: History },
  { href: "/admin/settings", label: "Settings", Icon: Settings },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-2 lg:flex-col lg:gap-1">
        {items.map(({ href, label, Icon, exact }) => {
          const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-2.5 rounded-xl px-3.5 py-2 text-[0.95rem] font-semibold whitespace-nowrap transition ${
                  active ? "bg-primary text-on-primary" : "text-foreground hover:bg-soft"
                }`}
              >
                <Icon className="size-4.5" aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
