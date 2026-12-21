"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Library, ShoppingCart, User } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useCart } from "@/components/cart-provider";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { count, hydrated } = useCart();
  const { user } = useAuth();
  const items = [
    { href: "/", label: "Home", Icon: House },
    { href: "/resources", label: "Browse", Icon: Library },
    { href: "/cart", label: "Cart", Icon: ShoppingCart },
    { href: user ? "/dashboard" : "/login", label: "Account", Icon: User },
  ];

  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map(({ href, label, Icon }) => {
          const active =
            href === "/" ? pathname === "/" : label === "Account" ? /^\/(dashboard|login|register)/.test(pathname) : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[3.5rem] flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                  active ? "text-primary" : "text-muted"
                }`}
              >
                <span className="relative">
                  <Icon className="size-5.5" aria-hidden="true" />
                  {href === "/cart" && hydrated && count > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 grid min-w-4.5 place-items-center rounded-full bg-accent px-1 text-[0.65rem] leading-4.5 font-bold text-on-accent">
                      {count}
                    </span>
                  )}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
