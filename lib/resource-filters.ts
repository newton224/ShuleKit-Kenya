import { sortOptions, type SortValue } from "@/lib/taxonomy";
import type { ResourceFilters } from "@/types/resource";

type RawParams = Record<string, string | string[] | undefined>;

const SLUG = /^[a-z0-9-]{1,60}$/;

function first(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v === undefined || v === "" ? undefined : v;
}

function slug(value: string | string[] | undefined): string | undefined {
  const v = first(value);
  return v && SLUG.test(v) ? v : undefined;
}

function amount(value: string | string[] | undefined): number | undefined {
  const v = first(value);
  if (!v || !/^\d{1,6}$/.test(v)) return undefined;
  return Number(v);
}

/** Tolerant parser: invalid or unknown values are dropped rather than throwing. */
export function parseFilters(params: RawParams): ResourceFilters {
  const q = first(params.q)?.trim().slice(0, 100) || undefined;
  const sortRaw = first(params.sort);
  const sort: SortValue = sortOptions.some((o) => o.value === sortRaw) ? (sortRaw as SortValue) : "newest";
  const priceRaw = first(params.price);
  const pageRaw = Number(first(params.page));
  const page = Number.isInteger(pageRaw) && pageRaw >= 1 && pageRaw <= 500 ? pageRaw : 1;

  return {
    q,
    grade: slug(params.grade),
    level: slug(params.level),
    subject: slug(params.subject),
    term: slug(params.term),
    category: slug(params.category),
    price: priceRaw === "free" || priceRaw === "paid" ? priceRaw : undefined,
    min: amount(params.min),
    max: amount(params.max),
    sort,
    page,
  };
}

/** Build a /resources query string from filters, with optional overrides. */
export function filtersToQuery(filters: Partial<ResourceFilters>, overrides: Partial<ResourceFilters> = {}): string {
  const merged = { ...filters, ...overrides };
  const params = new URLSearchParams();
  const set = (key: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  };
  set("q", merged.q);
  set("category", merged.category);
  set("level", merged.level);
  set("grade", merged.grade);
  set("subject", merged.subject);
  set("term", merged.term);
  set("price", merged.price);
  set("min", merged.min);
  set("max", merged.max);
  if (merged.sort && merged.sort !== "newest") set("sort", merged.sort);
  if (merged.page && merged.page > 1) set("page", merged.page);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function hasActiveFilters(f: ResourceFilters): boolean {
  return Boolean(
    f.q || f.grade || f.level || f.subject || f.term || f.category || f.price || f.min !== undefined || f.max !== undefined,
  );
}
