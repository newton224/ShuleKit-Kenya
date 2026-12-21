import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { filtersToQuery } from "@/lib/resource-filters";
import type { ResourceFilters } from "@/types/resource";

export function Pagination({ filters, total, pageSize }: { filters: ResourceFilters; total: number; pageSize: number }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;

  const current = filters.page;
  const href = (page: number) => `/resources${filtersToQuery(filters, { page })}`;

  const pages: (number | "gap")[] = [];
  for (let p = 1; p <= totalPages; p += 1) {
    if (p === 1 || p === totalPages || Math.abs(p - current) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== "gap") pages.push("gap");
  }

  const base = "inline-flex size-11 items-center justify-center rounded-xl border text-sm font-semibold transition";

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1.5">
      {current > 1 ? (
        <Link href={href(current - 1)} rel="prev" aria-label="Previous page" className={`${base} border-border bg-surface hover:border-primary`}>
          <ChevronLeft className="size-5" aria-hidden="true" />
        </Link>
      ) : null}
      {pages.map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-muted" aria-hidden="true">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            aria-current={p === current ? "page" : undefined}
            aria-label={`Page ${p}`}
            className={`${base} ${p === current ? "border-primary bg-primary text-on-primary" : "border-border bg-surface hover:border-primary"}`}
          >
            {p}
          </Link>
        ),
      )}
      {current < totalPages ? (
        <Link href={href(current + 1)} rel="next" aria-label="Next page" className={`${base} border-border bg-surface hover:border-primary`}>
          <ChevronRight className="size-5" aria-hidden="true" />
        </Link>
      ) : null}
    </nav>
  );
}
