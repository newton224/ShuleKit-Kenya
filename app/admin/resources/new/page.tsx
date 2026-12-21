import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { ResourceForm } from "@/components/admin/resource-form";
import { adminContext } from "@/lib/admin";
import { loadTaxonomyOptions } from "@/lib/admin/taxonomy-data";

export const metadata: Metadata = { title: "New resource" };

export default async function NewResourcePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const uuid = z.uuid();
  const pick = (v: string | string[] | undefined) => { const x = Array.isArray(v) ? v[0] : v; return x && uuid.safeParse(x).success ? x : undefined; };
  const { db } = await adminContext();
  const { categories, grades, subjects } = await loadTaxonomyOptions(db);
  return (
    <section aria-labelledby="new-h" className="space-y-5">
      <Link href="/admin/resources" className="text-sm font-semibold text-primary hover:underline">← All resources</Link>
      <h2 id="new-h" className="text-2xl">New resource</h2>
      <p className="max-w-2xl text-muted">Start with the details. After saving you can upload the cover and the paid file, then publish.</p>
      <ResourceForm values={{ categoryId: pick(sp.category), gradeId: pick(sp.grade) }} categories={categories} grades={grades} subjects={subjects} />
    </section>
  );
}
