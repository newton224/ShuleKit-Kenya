import "server-only";
import { RESOURCE_SELECT } from "@/lib/resources";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Resource } from "@/types/resource";

/** All reads run as the signed-in user, so Row Level Security guarantees they only ever see their own rows. */

export type PurchaseRow = {
  id: string;
  purchased_at: string;
  resource: Pick<Resource, "id" | "title" | "slug" | "file_format" | "file_size"> & { grade: { name: string }; category: { name: string } };
};

export type DownloadRow = {
  id: string;
  downloaded_at: string;
  resource: { title: string; slug: string; file_format: string } | null;
};

const PURCHASE_SELECT = "id,purchased_at,resource:resources!inner(id,title,slug,file_format,file_size,grade:grades(name),category:categories(name))";

export async function getPurchases(limit?: number): Promise<{ rows: PurchaseRow[]; error: boolean }> {
  const supabase = await createServerSupabase();
  let query = supabase.from("purchases").select(PURCHASE_SELECT).order("purchased_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) console.error("[dashboard] purchases failed:", error.message);
  return { rows: (data ?? []) as unknown as PurchaseRow[], error: Boolean(error) };
}

export async function getDownloads(limit?: number): Promise<{ rows: DownloadRow[]; error: boolean }> {
  const supabase = await createServerSupabase();
  let query = supabase
    .from("downloads")
    .select("id,downloaded_at,resource:resources(title,slug,file_format)")
    .order("downloaded_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) console.error("[dashboard] downloads failed:", error.message);
  return { rows: (data ?? []) as unknown as DownloadRow[], error: Boolean(error) };
}

export async function getSavedResources(): Promise<{ rows: Resource[]; error: boolean }> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("saved_resources")
    .select(`created_at,resource:resources!inner(${RESOURCE_SELECT})`)
    .eq("resource.status", "published")
    .order("created_at", { ascending: false });
  if (error) console.error("[dashboard] saved failed:", error.message);
  const rows = ((data ?? []) as unknown as { resource: Resource }[]).map((r) => r.resource);
  return { rows, error: Boolean(error) };
}

export async function getCounts(): Promise<{ purchases: number; downloads: number; saved: number }> {
  const supabase = await createServerSupabase();
  const count = async (table: "purchases" | "downloads" | "saved_resources") => {
    const { count: n } = await supabase.from(table).select("id", { count: "exact", head: true });
    return n ?? 0;
  };
  const [purchases, downloads, saved] = await Promise.all([count("purchases"), count("downloads"), count("saved_resources")]);
  return { purchases, downloads, saved };
}

export type OrderRow = {
  id: string;
  order_number: string;
  total_amount: number;
  payment_status: "pending" | "paid" | "failed" | "cancelled";
  created_at: string;
  items: { price_at_purchase: number; resource: { title: string; slug: string } | null }[];
  payments: { transaction_status: string; mpesa_receipt_number: string | null; created_at: string }[];
};

export async function getOrders(limit = 50): Promise<{ rows: OrderRow[]; error: boolean }> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("orders")
    .select("id,order_number,total_amount,payment_status,created_at,items:order_items(price_at_purchase,resource:resources(title,slug)),payments(transaction_status,mpesa_receipt_number,created_at)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) console.error("[dashboard] orders failed:", error.message);
  return { rows: (data ?? []) as unknown as OrderRow[], error: Boolean(error) };
}
