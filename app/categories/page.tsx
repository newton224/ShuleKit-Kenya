import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { PageHeader } from "@/components/page-header";
import { getTaxonomy } from "@/lib/taxonomy-db";

export const metadata: Metadata = {
  title: "Resource Types",
  description: "Lesson plans, schemes of work, exam papers, revision papers, marking schemes, notes, worksheets and more for the CBC.",
  alternates: { canonical: "/categories" },
};

export default async function CategoriesPage() {
  const { categories } = await getTaxonomy();
  return (
    <>
      <PageHeader
        eyebrow="Resource types"
        title="Find the right kind of resource"
        description="Every resource on ShuleKit belongs to one of these types."
        crumbs={[{ label: "Home", href: "/" }, { label: "Resource types" }]}
      />
      <div className="container-page py-10">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link href={`/resources?category=${c.slug}`} className="card group flex h-full gap-4 p-5 transition hover:border-primary hover:shadow-pop">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-soft text-primary transition group-hover:bg-primary group-hover:text-on-primary">
                  <CategoryIcon icon={c.icon} className="size-6" />
                </span>
                <span>
                  <span className="block font-display text-lg font-bold">{c.name}</span>
                  <span className="mt-1 block text-muted">{c.description}</span>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                    Browse <ArrowRight className="size-4" aria-hidden="true" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
