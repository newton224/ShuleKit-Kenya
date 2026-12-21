import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";
import type { Resource, ResourceFilters, ResourceListResult } from "@/types/resource";

export const PAGE_SIZE = 12;

const BASE_COLUMNS =
  "id,title,slug,description,price,compare_at_price,term,year,cover_image,preview_path,file_format,file_size,includes,curriculum_alignment,purchase_count,created_at,updated_at";

function selectClause(subjectRequired: boolean): string {
  const subject = subjectRequired ? "subject:subjects!inner(name,slug)" : "subject:subjects(name,slug)";
  return `${BASE_COLUMNS},category:categories!inner(name,slug),grade:grades!inner(name,slug,level),${subject}`;
}

/** Select clause for embedding a full public resource (used by dashboard lists too). */
export const RESOURCE_SELECT = selectClause(false);

function toResource(row: unknown): Resource {
  return row as Resource;
}

/** Published resources matching the filters. Visibility is also enforced by RLS. */
export async function listResources(filters: ResourceFilters, pageSize = PAGE_SIZE): Promise<ResourceListResult> {
  if (!isSupabaseConfigured()) return { status: "unconfigured" };

  try {
    const supabase = createPublicClient();
    let query = supabase
      .from("resources")
      .select(selectClause(Boolean(filters.subject)), { count: "exact" })
      .eq("status", "published");

    if (filters.q) {
      const tokens = filters.q
        .toLowerCase()
        .split(/\s+/)
        .map((t) => t.replace(/[^\p{L}\p{N}-]/gu, ""))
        .filter(Boolean)
        .slice(0, 6);
      for (const token of tokens) query = query.ilike("search_text", `%${token}%`);
    }
    if (filters.category) query = query.eq("category.slug", filters.category);
    if (filters.grade) query = query.eq("grade.slug", filters.grade);
    if (filters.level) query = query.eq("grade.level", filters.level);
    if (filters.subject) query = query.eq("subject.slug", filters.subject);
    if (filters.term) query = query.in("term", [filters.term, "all-terms"]);
    if (filters.price === "free") query = query.eq("price", 0);
    if (filters.price === "paid") query = query.gt("price", 0);
    if (filters.min !== undefined) query = query.gte("price", filters.min);
    if (filters.max !== undefined) query = query.lte("price", filters.max);

    switch (filters.sort) {
      case "popular":
        query = query.order("purchase_count", { ascending: false }).order("created_at", { ascending: false });
        break;
      case "price-asc":
        query = query.order("price", { ascending: true }).order("created_at", { ascending: false });
        break;
      case "price-desc":
        query = query.order("price", { ascending: false }).order("created_at", { ascending: false });
        break;
      default:
        query = query.order("published_at", { ascending: false, nullsFirst: false });
    }

    const from = (filters.page - 1) * pageSize;
    const { data, count, error } = await query.range(from, from + pageSize - 1);
    if (error) {
      console.error("[resources] list failed:", error.message);
      return { status: "error", message: "We couldn't load resources right now." };
    }
    return {
      status: "ok",
      items: (data ?? []).map(toResource),
      total: count ?? 0,
      page: filters.page,
      pageSize,
    };
  } catch (err) {
    console.error("[resources] list threw:", err instanceof Error ? err.message : err);
    return { status: "error", message: "We couldn't load resources right now." };
  }
}

export async function getResourceBySlug(slug: string): Promise<Resource | null> {
  if (!isSupabaseConfigured() || !/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("resources")
      .select(selectClause(false))
      .eq("status", "published")
      .eq("slug", slug)
      .maybeSingle();
    if (error) {
      console.error("[resources] detail failed:", error.message);
      return null;
    }
    return data ? toResource(data) : null;
  } catch (err) {
    console.error("[resources] detail threw:", err instanceof Error ? err.message : err);
    return null;
  }
}

/** Other published resources in the same grade or subject. */
export async function getRelatedResources(resource: Resource, limit = 4): Promise<Resource[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("resources")
      .select(selectClause(false))
      .eq("status", "published")
      .eq("grade.slug", resource.grade.slug)
      .neq("id", resource.id)
      .order("purchase_count", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) return [];
    return (data ?? []).map(toResource);
  } catch {
    return [];
  }
}

export async function getPublishedSlugs(): Promise<{ slug: string; updated_at: string }[]> {
  if (!isSupabaseConfigured()) return [];
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("resources")
      .select("slug,updated_at")
      .eq("status", "published")
      .order("updated_at", { ascending: false })
      .limit(5000);
    if (error) return [];
    return data ?? [];
  } catch {
    return [];
  }
}
