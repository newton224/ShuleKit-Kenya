import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireAdmin } from "@/lib/auth";
import { createServiceSupabase } from "@/lib/supabase/admin";

export type AdminContext = { db: SupabaseClient; adminId: string; adminEmail: string };

/**
 * The ONLY way admin pages and actions get a privileged database client. It verifies the
 * signed-in user is an active admin first (non-admins get a 404, signed-out visitors go to
 * login), so a privileged query cannot be written without passing the gate.
 */
export async function adminContext(): Promise<AdminContext> {
  const { user, profile } = await requireAdmin();
  return { db: createServiceSupabase(), adminId: user.id, adminEmail: profile.email };
}

/** Records an administrator action. Failures are logged, never thrown (the action itself already happened). */
export async function audit(ctx: AdminContext, action: string, targetType: string, targetId: string | null, details: Record<string, unknown> = {}) {
  const { error } = await ctx.db.from("admin_audit_log").insert({ admin_id: ctx.adminId, action, target_type: targetType, target_id: targetId, details });
  if (error) console.error("[audit] could not record", action, error.message);
}

export const ADMIN_PAGE_SIZE = 25;

export function pageParam(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(n) && n >= 1 && n <= 10_000 ? n : 1;
}

export function firstParam(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v && v.trim() ? v.trim().slice(0, 100) : undefined;
}

/** Escapes characters that have meaning inside a PostgREST `ilike` / `or` filter. */
export function safeSearchTerm(input: string): string {
  return input.replace(/[^\p{L}\p{N}\s@.\-_]/gu, "").trim();
}
