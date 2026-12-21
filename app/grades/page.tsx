import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { getTaxonomy } from "@/lib/taxonomy-db";

export const metadata: Metadata = {
  title: "Learning Levels and Grades",
  description: "Browse CBC resources by learning level and grade, from PP1 to Grade 12.",
  alternates: { canonical: "/grades" },
};

export default async function GradesPage() {
  const { levels } = await getTaxonomy();
  return (
    <>
      <PageHeader
        eyebrow="Learning levels"
        title="Browse by level and grade"
        description="Choose a learning level to see all its resources, or jump straight to a grade."
        crumbs={[{ label: "Home", href: "/" }, { label: "Learning levels" }]}
      />
      <div className="container-page grid gap-5 py-10 lg:grid-cols-2">
        {levels.map((level) => (
          <section key={level.slug} aria-labelledby={`level-${level.slug}`} className="card p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id={`level-${level.slug}`} className="text-2xl">
                  {level.name}
                </h2>
                <p className="mt-0.5 text-sm font-semibold text-primary">{level.gradeRange}</p>
              </div>
              <Link href={`/resources?level=${level.slug}`} className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
                All {level.name} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-3 text-muted">{level.description}</p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {level.grades.map((g) => (
                <li key={g.slug}>
                  <Link href={`/resources?grade=${g.slug}`} className="chip">
                    {g.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
