import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { getTaxonomy, subjectsForLevelIn } from "@/lib/taxonomy-db";

export const metadata: Metadata = {
  title: "Subjects and Learning Areas",
  description: "Browse CBC resources by subject and learning area across every learning level.",
  alternates: { canonical: "/subjects" },
};

export default async function SubjectsPage() {
  const taxonomy = await getTaxonomy();
  const { levels } = taxonomy;
  return (
    <>
      <PageHeader
        eyebrow="Subjects"
        title="Browse by subject and learning area"
        description="Learning areas are grouped by the level at which they are taught."
        crumbs={[{ label: "Home", href: "/" }, { label: "Subjects" }]}
      />
      <div className="container-page space-y-6 py-10">
        {levels.map((level) => (
          <section key={level.slug} aria-labelledby={`subjects-${level.slug}`} className="card p-6">
            <h2 id={`subjects-${level.slug}`} className="text-xl sm:text-2xl">
              {level.name} <span className="text-base font-semibold text-muted">· {level.gradeRange}</span>
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {subjectsForLevelIn(taxonomy, level.slug).map((s) => (
                <li key={s.slug}>
                  <Link href={`/resources?subject=${s.slug}&level=${level.slug}`} className="chip">
                    {s.name}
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
