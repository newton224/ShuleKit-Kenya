import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Option } from "@/components/admin/resource-form";

/** Options for the resource form's dropdowns (includes inactive items so existing resources still show them). */
export async function loadTaxonomyOptions(db: SupabaseClient): Promise<{ categories: Option[]; grades: Option[]; subjects: Option[] }> {
  const [c, g, s] = await Promise.all([
    db.from("categories").select("id,name,is_active").order("sort_order"),
    db.from("grades").select("id,name,level,sort_order,is_active").order("sort_order"),
    db.from("subjects").select("id,name,is_active").order("name"),
  ]);
  const label = (name: string, active: boolean) => (active ? name : `${name} (hidden)`);
  return {
    categories: (c.data ?? []).map((r) => ({ id: r.id as string, name: label(r.name as string, r.is_active as boolean) })),
    grades: (g.data ?? []).map((r) => ({ id: r.id as string, name: label(r.name as string, r.is_active as boolean), group: String(r.level).replace(/-/g, " ") })),
    subjects: (s.data ?? []).map((r) => ({ id: r.id as string, name: label(r.name as string, r.is_active as boolean) })),
  };
}
