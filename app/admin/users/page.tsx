import type { Metadata } from "next";
import { FilterLinks, Pager, StatusBadge, TableWrap, formatDateTime, td, th } from "@/components/admin/ui";
import { ADMIN_PAGE_SIZE, adminContext, firstParam, pageParam, safeSearchTerm } from "@/lib/admin";
import { updateUser } from "@/lib/admin/user-actions";

export const metadata: Metadata = { title: "Users" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const ROLES = ["customer", "contributor", "admin"];
const MESSAGES: Record<string, { ok: boolean; text: string }> = {
  updated: { ok: true, text: "User updated." },
  invalid: { ok: false, text: "Invalid request." },
  self: { ok: false, text: "You cannot change your own account here. Ask another admin." },
  last_admin: { ok: false, text: "There must always be at least one active admin." },
  failed: { ok: false, text: "Could not update that user." },
};

export default async function AdminUsersPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const role = ROLES.includes(firstParam(sp.role) ?? "") ? firstParam(sp.role) : undefined;
  const q = safeSearchTerm(firstParam(sp.q) ?? "");
  const page = pageParam(sp.page);
  const { db, adminId } = await adminContext();

  let query = db
    .from("profiles")
    .select("id,full_name,email,phone,role,status,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (role) query = query.eq("role", role);
  if (q) query = query.or(`email.ilike.%${q}%,full_name.ilike.%${q}%`);
  const { data, count, error } = await query;
  if (error) console.error("[admin] users failed:", error.message);
  const rows = (data ?? []) as { id: string; full_name: string; email: string; phone: string | null; role: string; status: string; created_at: string }[];
  const msg = MESSAGES[firstParam(sp.notice) ?? firstParam(sp.error) ?? ""];

  return (
    <section aria-labelledby="users-h" className="space-y-5">
      <h2 id="users-h" className="text-2xl">Users</h2>
      {msg && <p className={`rounded-lg border p-3 text-sm ${msg.ok ? "border-success/40 bg-success/10" : "border-danger/40 bg-danger/10"}`} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      <form className="flex flex-col gap-3 sm:flex-row" role="search">
        <label htmlFor="q" className="sr-only">Search users</label>
        <input id="q" name="q" defaultValue={q} placeholder="Name or email" className="input sm:max-w-sm" maxLength={60} />
        {role && <input type="hidden" name="role" value={role} />}
        <button className="btn btn-outline" type="submit">Search</button>
      </form>
      <FilterLinks basePath="/admin/users" param="role" current={role} params={{ q: q || undefined }} options={[{ value: "", label: "All" }, ...ROLES.map((r) => ({ value: r, label: r[0].toUpperCase() + r.slice(1) }))]} />
      {error ? (
        <div className="card p-6" role="alert">We could not load users.</div>
      ) : rows.length === 0 ? (
        <div className="card p-6 text-muted">No users match.</div>
      ) : (
        <TableWrap>
          <thead className="border-b border-border"><tr><th className={th}>User</th><th className={th}>Role</th><th className={th}>Status</th><th className={th}>Joined</th><th className={th}>Actions</th></tr></thead>
          <tbody className="divide-y divide-border">
            {rows.map((u) => (
              <tr key={u.id}>
                <td className={td}><span className="font-semibold">{u.full_name || "—"}</span>{u.id === adminId && <span className="badge ml-2">You</span>}<br /><span className="text-muted">{u.email}</span>{u.phone && <><br /><span className="text-muted">{u.phone}</span></>}</td>
                <td className={`${td} capitalize`}>{u.role}</td>
                <td className={td}><StatusBadge value={u.status} /></td>
                <td className={`${td} whitespace-nowrap`}>{formatDateTime(u.created_at)}</td>
                <td className={td}>
                  {u.id === adminId ? <span className="text-muted">—</span> : (
                    <div className="flex flex-wrap gap-2">
                      <form action={updateUser}>
                        <input type="hidden" name="userId" value={u.id} />
                        <button name="op" value={u.status === "active" ? "suspend" : "reactivate"} className="btn btn-outline btn-sm">{u.status === "active" ? "Suspend" : "Reactivate"}</button>
                      </form>
                      <form action={updateUser} className="flex gap-1">
                        <input type="hidden" name="userId" value={u.id} />
                        {ROLES.filter((r) => r !== u.role).map((r) => (
                          <button key={r} name="op" value={`role-${r}`} className="btn btn-ghost btn-sm" title={`Make ${r}`}>Make {r}</button>
                        ))}
                      </form>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
      <Pager page={page} total={count ?? 0} pageSize={ADMIN_PAGE_SIZE} basePath="/admin/users" params={{ role, q: q || undefined }} />
    </section>
  );
}
