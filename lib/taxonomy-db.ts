import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";
import { categories as staticCategories, levels as staticLevels, subjects as staticSubjects, type CategoryDef } from "@/lib/taxonomy";

export type TaxLevel = { slug: string; name: string; gradeRange: string; description: string; grades: { slug: string; name: string }[] };
export type TaxSubject = { slug: string; name: string; levels: string[] };
export type Taxonomy = {
  levels: TaxLevel[];
  categories: CategoryDef[];
  subjects: TaxSubject[];
  /** "database" when read from Supabase (admin edits apply); "builtin" when falling back to the CBC lists in code. */
  source: "database" | "builtin";
};

const builtin = (): Taxonomy => ({
  levels: staticLevels.map((l) => ({ slug: l.slug, name: l.name, gradeRange: l.gradeRange, description: l.description, grades: l.grades })),
  categories: staticCategories,
  subjects: staticSubjects.map((s) => ({ slug: s.slug, name: s.name, levels: [...s.levels] })),
  source: "builtin",
});

/**
 * Levels, grades, resource types and subjects for menus and browse pages. Read from the
 * database (so admin changes show up within a minute); falls back to the built-in CBC lists
 * if Supabase is not configured, unreachable, or has not been seeded yet.
 */
export async function getTaxonomy(): Promise<Taxonomy> {
  if (!isSupabaseConfigured()) return builtin();
  try {
    const db = createPublicClient();
    const [l, g, c, s] = await Promise.all([
      db.from("levels").select("slug,name,grade_range,description").order("sort_order"),
      db.from("grades").select("slug,name,level").order("sort_order"),
      db.from("categories").select("slug,name,description,icon").order("sort_order"),
      db.from("subjects").select("slug,name,levels").order("name"),
    ]);
    if (l.error || g.error || c.error || s.error || !l.data?.length || !c.data?.length) return builtin();

    return {
      source: "database",
      levels: l.data.map((lv) => ({
        slug: lv.slug as string,
        name: lv.name as string,
        gradeRange: lv.grade_range as string,
        description: lv.description as string,
        grades: (g.data ?? []).filter((gr) => gr.level === lv.slug).map((gr) => ({ slug: gr.slug as string, name: gr.name as string })),
      })),
      categories: c.data.map((cat) => ({ slug: cat.slug as string, name: cat.name as string, description: cat.description as string, icon: cat.icon as string })),
      subjects: (s.data ?? []).map((su) => ({ slug: su.slug as string, name: su.name as string, levels: (su.levels as string[]) ?? [] })),
    };
  } catch {
    return builtin();
  }
}

export const subjectsForLevelIn = (t: Taxonomy, level: string) => t.subjects.filter((s) => s.levels.includes(level));
export const gradeIn = (t: Taxonomy, slug: string) => {
  for (const l of t.levels) {
    const g = l.grades.find((x) => x.slug === slug);
    if (g) return { ...g, level: l.slug };
  }
  return undefined;
};
