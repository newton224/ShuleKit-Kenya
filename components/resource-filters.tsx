"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { useRef, useState } from "react";
import { sortOptions, terms } from "@/lib/taxonomy";
import type { Taxonomy } from "@/lib/taxonomy-db";
import type { ResourceFilters as Filters } from "@/types/resource";

function activeCount(f: Filters): number {
  return [f.q, f.category, f.level, f.grade, f.subject, f.term, f.price, f.min, f.max].filter((v) => v !== undefined && v !== "").length;
}

export function ResourceFilters({ filters, taxonomy }: { filters: Filters; taxonomy: Taxonomy }) {
  const { categories, levels } = taxonomy;
  const uniqueSubjects = [...taxonomy.subjects].sort((a, b) => a.name.localeCompare(b.name));
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const active = activeCount(filters);

  function submit() {
    const form = formRef.current;
    if (!form) return;
    const params = new URLSearchParams();
    new FormData(form).forEach((value, key) => {
      const v = typeof value === "string" ? value.trim() : "";
      if (v) params.set(key, v);
    });
    if (params.get("sort") === "newest") params.delete("sort");
    const qs = params.toString();
    router.push(qs ? `/resources?${qs}` : "/resources");
  }

  // Remount when the URL-driven filters change so the controls always match the page.
  const formKey = JSON.stringify(filters);

  const label = "mb-1.5 block text-sm font-semibold";

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="resource-filter-panel"
        className="btn btn-outline w-full justify-between lg:hidden"
      >
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal className="size-5" aria-hidden="true" />
          Filters and sorting
        </span>
        {active > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-on-primary">{active}</span>}
      </button>

      <form
        key={formKey}
        ref={formRef}
        id="resource-filter-panel"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className={`${open ? "block" : "hidden"} card mt-3 space-y-4 p-4 sm:p-5 lg:mt-0 lg:block`}
        aria-label="Filter resources"
      >
        <div>
          <label htmlFor="f-q" className={label}>
            Search
          </label>
          <input id="f-q" name="q" type="search" defaultValue={filters.q ?? ""} maxLength={100} placeholder="Title, grade, subject…" className="input" />
        </div>

        <div>
          <label htmlFor="f-category" className={label}>
            Resource type
          </label>
          <select id="f-category" name="category" defaultValue={filters.category ?? ""} onChange={submit} className="input">
            <option value="">All types</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="f-level" className={label}>
            Learning level
          </label>
          <select id="f-level" name="level" defaultValue={filters.level ?? ""} onChange={submit} className="input">
            <option value="">All levels</option>
            {levels.map((l) => (
              <option key={l.slug} value={l.slug}>
                {l.name} ({l.gradeRange})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="f-grade" className={label}>
            Grade
          </label>
          <select id="f-grade" name="grade" defaultValue={filters.grade ?? ""} onChange={submit} className="input">
            <option value="">All grades</option>
            {levels.map((l) => (
              <optgroup key={l.slug} label={l.name}>
                {l.grades.map((g) => (
                  <option key={g.slug} value={g.slug}>
                    {g.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="f-subject" className={label}>
            Subject / learning area
          </label>
          <select id="f-subject" name="subject" defaultValue={filters.subject ?? ""} onChange={submit} className="input">
            <option value="">All subjects</option>
            {uniqueSubjects.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="f-term" className={label}>
            Term
          </label>
          <select id="f-term" name="term" defaultValue={filters.term ?? ""} onChange={submit} className="input">
            <option value="">Any term</option>
            {terms
              .filter((t) => t.slug !== "all-terms")
              .map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
          </select>
        </div>

        <fieldset>
          <legend className={label}>Price (KSh)</legend>
          <div className="mb-2">
            <label htmlFor="f-price" className="sr-only">
              Free or paid
            </label>
            <select id="f-price" name="price" defaultValue={filters.price ?? ""} onChange={submit} className="input">
              <option value="">Free and paid</option>
              <option value="free">Free only</option>
              <option value="paid">Paid only</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="f-min" className="sr-only">
                Minimum price
              </label>
              <input id="f-min" name="min" type="number" inputMode="numeric" min={0} max={999999} defaultValue={filters.min ?? ""} placeholder="Min" className="input" />
            </div>
            <div>
              <label htmlFor="f-max" className="sr-only">
                Maximum price
              </label>
              <input id="f-max" name="max" type="number" inputMode="numeric" min={0} max={999999} defaultValue={filters.max ?? ""} placeholder="Max" className="input" />
            </div>
          </div>
        </fieldset>

        <div>
          <label htmlFor="f-sort" className={label}>
            Sort by
          </label>
          <select id="f-sort" name="sort" defaultValue={filters.sort} onChange={submit} className="input">
            {sortOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 pt-1">
          <button type="submit" className="btn btn-primary flex-1">
            Apply
          </button>
          {active > 0 && (
            <Link href="/resources" className="btn btn-outline">
              Clear
            </Link>
          )}
        </div>
      </form>
    </div>
  );
}
