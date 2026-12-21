import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { CategoryIcon, ICON_OPTIONS } from "@/components/category-icon";
import { StatusBadge } from "@/components/admin/ui";
import { adminContext, firstParam } from "@/lib/admin";
import { addTaxonomyItem, renameTaxonomyItem, toggleTaxonomyItem } from "@/lib/admin/taxonomy-actions";

export const metadata: Metadata = { title: "Categories and grades" };
type SP = Promise<Record<string, string | string[] | undefined>>;
type Item = { id: string; name: string; slug: string; is_active: boolean; level?: string; description?: string; icon?: string };

const MESSAGES: Record<string, { ok: boolean; text: string }> = {
  added: { ok: true, text: "Added." }, saved: { ok: true, text: "Saved." }, shown: { ok: true, text: "Now visible." }, hidden: { ok: true, text: "Hidden. Resources using it stay in the database." },
  err_invalid: { ok: false, text: "Please enter a valid name." }, err_duplicate: { ok: false, text: "An item with that name already exists." }, err_failed: { ok: false, text: "Could not save that change." },
};

function Section({ title, type, items, levels, counts }: { title: string; type: "category" | "grade" | "subject"; items: Item[]; levels?: { slug: string; name: string }[]; counts?: Record<string, { total: number; live: number }> }) {
  return (
    <section aria-labelledby={`h-${type}`} className="space-y-3">
      <h3 id={`h-${type}`} className="text-xl">{title} <span className="text-base font-normal text-muted">({items.length})</span></h3>
      <ul className="card divide-y divide-border">
        {items.map((i) => (
          <li key={i.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
            <form action={renameTaxonomyItem} className="flex min-w-0 grow items-center gap-2">
              <input type="hidden" name="type" value={type} /><input type="hidden" name="id" value={i.id} />
              <label className="sr-only" htmlFor={`n-${i.id}`}>Name</label>
              {type === "category" && <CategoryIcon icon={i.icon ?? "other"} className="size-5 shrink-0 text-primary" />}
              <input id={`n-${i.id}`} name="name" defaultValue={i.name} maxLength={80} className="input max-w-52" />
              {type === "category" && (
                <>
                  <label className="sr-only" htmlFor={`d-${i.id}`}>Short description</label>
                  <input id={`d-${i.id}`} name="description" defaultValue={i.description} maxLength={200} placeholder="Short description shown on the site" className="input hidden max-w-xs lg:block" />
                </>
              )}
              <button className="btn btn-ghost btn-sm">Save</button>
              {i.level && <span className="hidden text-xs text-muted sm:inline">{i.level.replace(/-/g, " ")}</span>}
            </form>
            <form action={toggleTaxonomyItem} className="flex flex-wrap items-center gap-2">
              {type === "category" && counts && (
                <>
                  <span className="text-sm text-muted">{counts[i.id]?.live ?? 0} live · {counts[i.id]?.total ?? 0} total</span>
                  <Link href={`/admin/resources/new?category=${i.id}`} className="btn btn-outline btn-sm">Add resource</Link>
                </>
              )}
              <input type="hidden" name="type" value={type} /><input type="hidden" name="id" value={i.id} />
              <StatusBadge value={i.is_active ? "active" : "unpublished"} />
              <button name="active" value={i.is_active ? "false" : "true"} className="btn btn-outline btn-sm">{i.is_active ? "Hide" : "Show"}</button>
            </form>
          </li>
        ))}
      </ul>
      <form action={addTaxonomyItem} className="flex flex-col gap-2 sm:flex-row">
        <input type="hidden" name="type" value={type} />
        <label className="sr-only" htmlFor={`add-${type}`}>New {type} name</label>
        <input id={`add-${type}`} name="name" required maxLength={80} placeholder={`Add a ${type}`} className="input sm:max-w-xs" />
        {type === "category" && (
          <>
            <label className="sr-only" htmlFor="add-category-desc">Short description</label>
            <input id="add-category-desc" name="description" maxLength={200} placeholder="Short description (shown on the site)" className="input sm:max-w-sm" />
            <label className="sr-only" htmlFor="add-category-icon">Icon</label>
            <select id="add-category-icon" name="icon" className="input sm:max-w-44" defaultValue="other">
              {ICON_OPTIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
            </select>
          </>
        )}
        {levels && (
          <select name="level" aria-label="Level" className="input sm:max-w-48" defaultValue={levels[0]?.slug}>
            {levels.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
          </select>
        )}
        <button className="btn btn-outline"><Plus className="size-4" aria-hidden="true" />Add</button>
      </form>
    </section>
  );
}

export default async function AdminTaxonomyPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { db } = await adminContext();
  const [c, g, s, l, r] = await Promise.all([
    db.from("categories").select("id,name,slug,is_active,description,icon").order("sort_order"),
    db.from("grades").select("id,name,slug,is_active,level").order("level").order("sort_order"),
    db.from("subjects").select("id,name,slug,is_active").order("name"),
    db.from("levels").select("slug,name").order("sort_order"),
    db.from("resources").select("category_id,status").limit(20000),
  ]);
  const counts: Record<string, { total: number; live: number }> = {};
  for (const row of (r.data ?? []) as { category_id: string; status: string }[]) {
    const e = (counts[row.category_id] ??= { total: 0, live: 0 });
    e.total += 1;
    if (row.status === "published") e.live += 1;
  }
  const msg = MESSAGES[firstParam(sp.notice) ?? firstParam(sp.error) ?? ""];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl">Groups, grades and subjects</h2>
        <p className="mt-2 max-w-2xl text-muted">
          A <strong>group</strong> is a section of the website, such as “Lesson Plans” or “Exam Papers”. Create one here and it gets its own page, appears in the menus and on the home page within about a minute, and you can then upload resources into it with their prices. Use <em>Add resource</em> beside a group to start a new upload already placed in that group. Hiding a group hides the resources in it from the public site.
        </p>
      </div>
      {msg && <p className={`rounded-lg border p-3 text-sm ${msg.ok ? "border-success/40 bg-success/10" : "border-danger/40 bg-danger/10"}`} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      <Section title="Groups (resource types)" type="category" items={(c.data ?? []) as Item[]} counts={counts} />
      <Section title="Grades" type="grade" items={(g.data ?? []) as Item[]} levels={(l.data ?? []) as { slug: string; name: string }[]} />
      <Section title="Subjects" type="subject" items={(s.data ?? []) as Item[]} />
    </div>
  );
}
