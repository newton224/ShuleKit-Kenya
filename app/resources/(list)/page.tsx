import type { Metadata } from "next";
import Link from "next/link";
import { SearchX, ServerCrash } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { ResourceCard } from "@/components/resource-card";
import { ResourceFilters } from "@/components/resource-filters";
import { hasActiveFilters, parseFilters } from "@/lib/resource-filters";
import { listResources } from "@/lib/resources";
import { getTaxonomy, gradeIn } from "@/lib/taxonomy-db";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const filters = parseFilters(await searchParams);
  const filtered = hasActiveFilters(filters) || filters.page > 1 || filters.sort !== "newest";
  const taxonomy = await getTaxonomy();
  const topic =
    (filters.category && taxonomy.categories.find((c) => c.slug === filters.category)?.name) ||
    (filters.subject && taxonomy.subjects.find((s) => s.slug === filters.subject)?.name) ||
    (filters.grade && gradeIn(taxonomy, filters.grade)?.name) ||
    (filters.level && taxonomy.levels.find((l) => l.slug === filters.level)?.name) ||
    null;

  return {
    title: filters.q ? `Search: ${filters.q}` : topic ? `${topic} resources` : "Browse CBC Resources",
    description: "Browse lesson plans, schemes of work, exam papers, notes and worksheets for Kenya's Competency-Based Curriculum.",
    alternates: { canonical: "/resources" },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function ResourcesPage({ searchParams }: Props) {
  const filters = parseFilters(await searchParams);
  const [result, taxonomy] = await Promise.all([listResources(filters), getTaxonomy()]);
  const filtered = hasActiveFilters(filters);
  const group = filters.category ? taxonomy.categories.find((c) => c.slug === filters.category) : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Marketplace"
        title={group ? group.name : "Browse CBC resources"}
        description={group?.description || "Lesson plans, schemes of work, exam papers, notes and worksheets, organised by grade, subject and term."}
        crumbs={group ? [{ label: "Home", href: "/" }, { label: "Resources", href: "/resources" }, { label: group.name }] : [{ label: "Home", href: "/" }, { label: "Resources" }]}
      />

      <div className="container-page grid gap-8 py-10 lg:grid-cols-[18.5rem_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <ResourceFilters filters={filters} taxonomy={taxonomy} />
        </aside>

        <section aria-live="polite" aria-label="Search results">
          {result.status === "ok" && result.items.length > 0 && (
            <>
              <p className="mb-5 text-muted">
                Showing <strong className="text-foreground">{(result.page - 1) * result.pageSize + 1}</strong>–
                <strong className="text-foreground">{(result.page - 1) * result.pageSize + result.items.length}</strong> of{" "}
                <strong className="text-foreground">{result.total}</strong> resource{result.total === 1 ? "" : "s"}
                {filters.q ? (
                  <>
                    {" "}
                    for “<span className="text-foreground">{filters.q}</span>”
                  </>
                ) : null}
              </p>
              <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {result.items.map((r, i) => (
                  <li key={r.id}>
                    <ResourceCard resource={r} priority={i < 3} />
                  </li>
                ))}
              </ul>
              <Pagination filters={filters} total={result.total} pageSize={result.pageSize} />
            </>
          )}

          {result.status === "ok" && result.items.length === 0 && result.total > 0 && (
            <EmptyState icon={SearchX} title="That page is empty" description="There are no resources on this page of the results.">
              <Link href="/resources" className="btn btn-primary">
                Back to all resources
              </Link>
            </EmptyState>
          )}

          {result.status === "ok" && result.items.length === 0 && result.total === 0 && (
            <EmptyState
              icon={SearchX}
              title={filtered ? "No matching resources" : "No resources published yet"}
              description={
                filtered
                  ? "We couldn't find anything for those filters. Try a different search, or clear the filters to see everything."
                  : "Our first CBC resources are being published. Please check back soon."
              }
            >
              {filtered && (
                <Link href="/resources" className="btn btn-primary">
                  Clear filters
                </Link>
              )}
            </EmptyState>
          )}

          {result.status === "unconfigured" && (
            <EmptyState icon={SearchX} title="No resources published yet" description="Our first CBC resources are being published. Please check back soon." />
          )}

          {result.status === "error" && (
            <EmptyState icon={ServerCrash} tone="error" title="We couldn't load resources" description={result.message}>
              <Link href="/resources" className="btn btn-primary">
                Try again
              </Link>
            </EmptyState>
          )}
        </section>
      </div>
    </>
  );
}
