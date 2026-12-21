import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { FilterLinks, Pager, StatusBadge, TableWrap, td, th } from "@/components/admin/ui";
import { ADMIN_PAGE_SIZE, adminContext, firstParam, pageParam, safeSearchTerm } from "@/lib/admin";
import { formatFileSize, formatKsh } from "@/lib/format";

export const metadata: Metadata = { title: "Resources" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const STATUSES = ["published", "draft", "unpublished"];

export default async function AdminResourcesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const status = STATUSES.includes(firstParam(sp.status) ?? "") ? firstParam(sp.status) : undefined;
  const q = safeSearchTerm(firstParam(sp.q) ?? "");
  const page = pageParam(sp.page);
  const { db } = await adminContext();

  let query = db
    .from("resources")
    .select("id,title,slug,price,status,file_format,file_size,storage_path,purchase_count,updated_at,category:categories(name),grade:grades(name)", { count: "exact" })
    .order("updated_at", { ascending: false })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  if (q) query = query.ilike("title", `%${q}%`);
  const { data, count, error } = await query;
  if (error) console.error("[admin] resources failed:", error.message);
  const rows = (data ?? []) as unknown as { id: string; title: string; price: number; status: string; file_format: string; file_size: number | null; storage_path: string | null; purchase_count: number; category: { name: string } | null; grade: { name: string } | null }[];
  const notice = firstParam(sp.notice) === "deleted" ? "Resource deleted." : null;

  return (
    <section aria-labelledby="res-h" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="res-h" className="text-2xl">Resources</h2>
        <Link href="/admin/resources/new" className="btn btn-primary"><Plus className="size-4" aria-hidden="true" />New resource</Link>
      </div>
      {notice && <p className="rounded-lg border border-success/40 bg-success/10 p-3 text-sm" role="status">{notice}</p>}
      <form className="flex flex-col gap-3 sm:flex-row" role="search">
        <label htmlFor="q" className="sr-only">Search resources</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search by title" className="input sm:max-w-sm" maxLength={60} />
        {status && <input type="hidden" name="status" value={status} />}
        <button className="btn btn-outline" type="submit">Search</button>
      </form>
      <FilterLinks basePath="/admin/resources" param="status" current={status} params={{ q: q || undefined }} options={[{ value: "", label: "All" }, ...STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))]} />
      {error ? (
        <div className="card p-6" role="alert">We could not load resources.</div>
      ) : rows.length === 0 ? (
        <div className="card p-6 text-muted">{q || status ? "No resources match." : "No resources yet. Create your first one, upload its file, then publish it."}</div>
      ) : (
        <TableWrap>
          <thead className="border-b border-border"><tr><th className={th}>Title</th><th className={th}>Type / grade</th><th className={th}>Price</th><th className={th}>File</th><th className={th}>Sales</th><th className={th}>Status</th></tr></thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className={`${td} max-w-xs`}><Link href={`/admin/resources/${r.id}`} className="font-semibold hover:text-primary">{r.title}</Link></td>
                <td className={td}>{r.category?.name}<br /><span className="text-muted">{r.grade?.name}</span></td>
                <td className={`${td} whitespace-nowrap`}>{formatKsh(r.price)}</td>
                <td className={`${td} whitespace-nowrap`}>{r.storage_path ? `${r.file_format.toUpperCase()} · ${formatFileSize(r.file_size)}` : <span className="text-warning">No file</span>}</td>
                <td className={td}>{r.purchase_count}</td>
                <td className={td}><StatusBadge value={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
      <Pager page={page} total={count ?? 0} pageSize={ADMIN_PAGE_SIZE} basePath="/admin/resources" params={{ status, q: q || undefined }} />
    </section>
  );
}
