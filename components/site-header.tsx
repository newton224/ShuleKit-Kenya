"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingCart, User, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { SearchForm } from "@/components/search-form";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeSegmented, ThemeToggle } from "@/components/theme-toggle";
import { useCart } from "@/components/cart-provider";
import { mainNav } from "@/lib/site";

export function SiteHeader({ categories }: { categories: { slug: string; name: string }[] }) {
  const pathname = usePathname();
  const { count, hydrated } = useCart();
  const { user, ready } = useAuth();
  const firstName = user?.name.split(" ")[0] ?? "";
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const closeAll = () => {
    setMenuOpen(false);
    setSearchOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface/92 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
      <div className="container-page flex h-16 items-center justify-between gap-3 lg:h-[4.5rem]">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 2xl:flex">
          {mainNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`rounded-lg px-3 py-2 text-[0.95rem] font-semibold transition hover:bg-soft hover:text-primary ${
                isActive(item.href) ? "bg-soft text-primary" : "text-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              setMenuOpen(false);
            }}
            aria-expanded={searchOpen}
            aria-controls="header-search"
            aria-label={searchOpen ? "Close search" : "Open search"}
            className="inline-flex size-11 items-center justify-center rounded-xl transition hover:bg-soft"
          >
            {searchOpen ? <X className="size-5" aria-hidden="true" /> : <Search className="size-5" aria-hidden="true" />}
          </button>

          <div className="hidden sm:block">
            <ThemeToggle />
          </div>

          <Link
            href="/cart"
            aria-label={hydrated && count > 0 ? `Cart, ${count} item${count === 1 ? "" : "s"}` : "Cart"}
            className="relative hidden size-11 items-center justify-center rounded-xl transition hover:bg-soft sm:inline-flex"
          >
            <ShoppingCart className="size-5" aria-hidden="true" />
            {hydrated && count > 0 && (
              <span className="absolute top-1 right-0.5 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[0.7rem] leading-5 font-bold text-on-accent">
                {count}
              </span>
            )}
          </Link>

          <Link
            href={user ? "/dashboard" : "/login"}
            aria-label={user ? "My account" : "Log in"}
            className="inline-flex size-11 items-center justify-center rounded-xl transition hover:bg-soft 2xl:hidden"
          >
            <User className="size-5" aria-hidden="true" />
          </Link>

          <div className="ml-2 hidden min-w-[11rem] items-center justify-end gap-2 2xl:flex">
            {user ? (
              <>
                <Link href="/dashboard" className="btn btn-outline btn-sm max-w-[9rem]">
                  <User className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{firstName}</span>
                </Link>
                <SignOutButton className="btn btn-ghost btn-sm" />
              </>
            ) : ready ? (
              <>
                <Link href="/login" className="btn btn-outline btn-sm">
                  Log in
                </Link>
                <Link href="/register" className="btn btn-primary btn-sm">
                  Register
                </Link>
              </>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => {
              setMenuOpen((v) => !v);
              setSearchOpen(false);
            }}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="inline-flex size-11 items-center justify-center rounded-xl transition hover:bg-soft 2xl:hidden"
          >
            {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div id="header-search" className="border-t border-border bg-surface">
          <div className="container-page py-4">
            <SearchForm autoFocus id="header-search-input" />
            <div className="mt-3 flex flex-wrap gap-2">
              {categories.map((c) => (
                <Link key={c.slug} href={`/resources?category=${c.slug}`} onClick={closeAll} className="chip">
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {menuOpen && (
        <div id="mobile-menu" className="border-t border-border bg-surface 2xl:hidden">
          <nav aria-label="Mobile" className="container-page grid gap-1 py-3">
            {mainNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeAll}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={`rounded-xl px-3 py-3 text-base font-semibold ${
                  isActive(item.href) ? "bg-soft text-primary" : "text-foreground hover:bg-soft"
                }`}
              >
                {item.label}
              </Link>
            ))}
            {user ? (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link href="/dashboard" onClick={closeAll} className="btn btn-primary">
                  My account
                </Link>
                <SignOutButton className="btn btn-outline w-full" onDone={closeAll} />
              </div>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link href="/login" onClick={closeAll} className="btn btn-outline">
                  Log in
                </Link>
                <Link href="/register" onClick={closeAll} className="btn btn-primary">
                  Register
                </Link>
              </div>
            )}
            <div className="mt-3">
              <ThemeSegmented />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
