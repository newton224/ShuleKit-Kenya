import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/public";
import { quoteSchema } from "@/lib/validation/checkout";

export const dynamic = "force-dynamic";

export type QuoteItem = { id: string; slug: string; title: string; price: number; gradeName: string; categoryName: string; status: "ok" | "owned" | "unavailable" };

/**
 * Authoritative prices and availability for the items in a cart. The browser's copy is only
 * display data; this is what the checkout page actually shows, and the database re-checks
 * everything again when the order is created.
 */
export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ error: "Unsupported request." }, { status: 415 });
  }
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const parsed = quoteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  const ids = [...new Set(parsed.data.resourceIds)];

  const supabase = await createServerSupabase();
  const [resources, purchases] = await Promise.all([
    supabase.from("resources").select("id,slug,title,price,grade:grades(name),category:categories(name)").in("id", ids).eq("status", "published"),
    supabase.from("purchases").select("resource_id").in("resource_id", ids),
  ]);
  if (resources.error || purchases.error) {
    console.error("[quote] failed:", resources.error?.message ?? purchases.error?.message);
    return NextResponse.json({ error: "Could not load your cart." }, { status: 502 });
  }

  const owned = new Set((purchases.data ?? []).map((p) => p.resource_id as string));
  const found = new Map((resources.data ?? []).map((r) => [r.id as string, r as unknown as { id: string; slug: string; title: string; price: number; grade: { name: string } | null; category: { name: string } | null }]));

  const items: QuoteItem[] = ids.map((id) => {
    const r = found.get(id);
    if (!r) return { id, slug: "", title: "No longer available", price: 0, gradeName: "", categoryName: "", status: "unavailable" };
    return { id, slug: r.slug, title: r.title, price: r.price, gradeName: r.grade?.name ?? "", categoryName: r.category?.name ?? "", status: owned.has(id) ? "owned" : "ok" };
  });
  const total = items.filter((i) => i.status === "ok").reduce((sum, i) => sum + i.price, 0);
  return NextResponse.json({ items, total });
}
