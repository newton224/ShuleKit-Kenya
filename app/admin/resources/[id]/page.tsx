import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ExternalLink } from "lucide-react";
import { FileUploader } from "@/components/admin/file-uploader";
import { ResourceForm } from "@/components/admin/resource-form";
import { StatusBadge } from "@/components/admin/ui";
import { adminContext, firstParam } from "@/lib/admin";
import { deleteResource, setResourceStatus } from "@/lib/admin/resource-actions";
import { loadTaxonomyOptions } from "@/lib/admin/taxonomy-data";
import { formatFileSize } from "@/lib/format";

export const metadata: Metadata = { title: "Edit resource" };
type SP = Promise<Record<string, string | string[] | undefined>>;

const NOTICES: Record<string, string> = {
  created: "Resource created. Now upload the file and a cover, then publish.",
  published: "Published. It is now visible on the site.",
  unpublished: "Unpublished. New visitors can no longer see it, but buyers keep their access.",
  draft: "Moved back to draft.",
};
const ERRORS: Record<string, string> = {
  needs_file: "Upload the paid file before publishing.",
  status_failed: "Could not change the status.",
  unpublish_first: "Unpublish this resource before deleting it.",
  has_sales: "This resource has orders or purchases, so it cannot be deleted. Unpublish it instead.",
  delete_failed: "Could not delete this resource.",
};

export default async function EditResourcePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const sp = await searchParams;
  const { db } = await adminContext();
  const { data: r } = await db.from("resources").select("*").eq("id", id).maybeSingle();
  if (!r) notFound();
  const { categories, grades, subjects } = await loadTaxonomyOptions(db);

  const notice = NOTICES[firstParam(sp.notice) ?? ""];
  const error = ERRORS[firstParam(sp.error) ?? ""];
  const hasFile = Boolean(r.storage_path);

  return (
    <section aria-labelledby="edit-h" className="space-y-6">
      <Link href="/admin/resources" className="text-sm font-semibold text-primary hover:underline">← All resources</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="edit-h" className="text-2xl">{r.title as string}</h2>
        <StatusBadge value={r.status as string} />
        {r.status === "published" && (
          <Link href={`/resources/${r.slug as string}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline" target="_blank">
            View on site <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
      {notice && <p className="rounded-lg border border-success/40 bg-success/10 p-3 text-sm" role="status">{notice}</p>}
      {error && <p className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm" role="alert">{error}</p>}

      <div className="grid gap-4 md:grid-cols-2">
        <FileUploader resourceId={id} kind="file" label="Paid file" accept=".pdf,.doc,.docx,.pptx,.xlsx,.zip" current={hasFile ? `${(r.file_format as string).toUpperCase()} · ${formatFileSize(r.file_size as number | null)}` : null} help="PDF, Word, PowerPoint, Excel or ZIP, up to 50 MB. Only buyers can ever download it. Duplicates and disguised files are rejected." />
        <FileUploader resourceId={id} kind="cover" label="Cover image" accept=".jpg,.jpeg,.png,.webp" current={r.cover_image ? "Uploaded" : null} help="JPG, PNG or WebP, up to 5 MB. Without one, a clean branded cover is generated." />
      </div>

      <div className="card flex flex-wrap items-center gap-3 p-4 sm:p-5">
        <p className="mr-auto max-w-md text-sm text-muted">
          {r.status === "published" ? "Visible to everyone." : hasFile ? "Ready to publish." : "Upload the paid file to enable publishing."}
        </p>
        {r.status !== "published" ? (
          <form action={setResourceStatus}>
            <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value="published" />
            <button className="btn btn-accent" disabled={!hasFile}>Publish</button>
          </form>
        ) : (
          <form action={setResourceStatus}>
            <input type="hidden" name="id" value={id} /><input type="hidden" name="status" value="unpublished" />
            <button className="btn btn-outline">Unpublish</button>
          </form>
        )}
      </div>

      <ResourceForm
        values={{
          id, title: r.title as string, slug: r.slug as string, description: r.description as string, categoryId: r.category_id as string, gradeId: r.grade_id as string,
          subjectId: (r.subject_id as string | null) ?? "", term: r.term as string, year: r.year ? String(r.year) : "", price: String(r.price),
          compareAtPrice: r.compare_at_price ? String(r.compare_at_price) : "", includes: (r.includes as string[]).join("\n"), curriculumAlignment: (r.curriculum_alignment as string | null) ?? "",
        }}
        categories={categories} grades={grades} subjects={subjects}
      />

      <div className="card border-danger/30 p-4 sm:p-5">
        <h3 className="text-lg">Delete resource</h3>
        <p className="mt-1 text-sm text-muted">Only drafts and unpublished resources with no sales can be deleted. This also removes the stored files.</p>
        <form action={deleteResource} className="mt-3">
          <input type="hidden" name="id" value={id} />
          <button className="btn btn-outline btn-sm text-danger">Delete permanently</button>
        </form>
      </div>
    </section>
  );
}
