"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Download, LayoutDashboard, LifeBuoy, Receipt, ReceiptText, Settings, UserRound } from "lucide-react";

const items = [
  { href: "/dashboard", label: "Overview", Icon: LayoutDashboard, exact: true },
  { href: "/dashboard/purchases", label: "My Purchases", Icon: Receipt },
  { href: "/dashboard/orders", label: "My Orders", Icon: ReceiptText },
  { href: "/dashboard/downloads", label: "My Downloads", Icon: Download },
  { href: "/dashboard/saved", label: "Saved Resources", Icon: Bookmark },
  { href: "/dashboard/profile", label: "My Profile", Icon: UserRound },
  { href: "/dashboard/settings", label: "Account Settings", Icon: Settings },
  { href: "/dashboard/help", label: "Help and Support", Icon: LifeBuoy },
];

export function DashboardNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Account" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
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
