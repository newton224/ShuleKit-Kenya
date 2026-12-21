import type { Metadata } from "next";
import { Download } from "lucide-react";
import { StatCard, TableWrap, td, th } from "@/components/admin/ui";
import { adminContext, firstParam } from "@/lib/admin";
import { parseRange } from "@/lib/admin/report-range";
import { formatKsh } from "@/lib/format";

export const metadata: Metadata = { title: "Reports" };
type SP = Promise<Record<string, string | string[] | undefined>>;
type Report = { orders: number; revenue: number; daily: { day: string; orders: number; revenue: number }[]; top: { id: string; title: string; sales: number; revenue: number }[]; categories: { name: string; sales: number; revenue: number }[] };

export default async function AdminReportsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const range = parseRange(firstParam(sp.from), firstParam(sp.to));
  const { db } = await adminContext();
  const { data, error } = await db.rpc("admin_report", { p_from: range.from, p_to: range.to });
  if (error) console.error("[admin] report failed:", error.message);
  const rep = data as Report | null;
  const maxDay = Math.max(1, ...(rep?.daily.map((d) => d.revenue) ?? [1]));
  const qs = `from=${range.from}&to=${range.to}`;

  return (
    <section aria-labelledby="rep-h" className="space-y-6">
      <h2 id="rep-h" className="text-2xl">Sales reports</h2>
      <form className="flex flex-col gap-3 sm:flex-row sm:items-end" aria-label="Report period">
        <div><label htmlFor="from" className="mb-1.5 block text-sm font-semibold">From</label><input id="from" name="from" type="date" defaultValue={range.from} className="input" /></div>
        <div><label htmlFor="to" className="mb-1.5 block text-sm font-semibold">To</label><input id="to" name="to" type="date" defaultValue={range.to} className="input" /></div>
        <button className="btn btn-primary" type="submit">Update</button>
      </form>
      <p className="text-sm text-muted">Counts confirmed M-Pesa payments only, by Kenya date. Free downloads are not revenue.</p>

      {!rep ? (
        <div className="card p-6" role="alert">We could not build this report. Check that all database migrations have been run.</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <StatCard label="Revenue" value={rep.revenue ? formatKsh(rep.revenue) : "KSh 0"} />
            <StatCard label="Paid orders" value={String(rep.orders)} hint={rep.orders ? `Average ${formatKsh(Math.round(rep.revenue / rep.orders))}` : undefined} />
          </div>
          <div className="flex flex-wrap gap-3">
            <a className="btn btn-outline btn-sm" href={`/admin/reports/export?kind=sales&${qs}`}><Download className="size-4" aria-hidden="true" />Download payments (CSV)</a>
            <a className="btn btn-outline btn-sm" href={`/admin/reports/export?kind=daily&${qs}`}><Download className="size-4" aria-hidden="true" />Download daily totals (CSV)</a>
          </div>

          {rep.orders === 0 ? (
            <div className="card p-6 text-muted">No confirmed payments in this period.</div>
          ) : (
            <>
              <div>
                <h3 className="mb-3 text-xl">Daily revenue</h3>
                <ul className="card divide-y divide-border">
                  {rep.daily.map((d) => (
                    <li key={d.day} className="flex items-center gap-3 p-3 text-sm">
                      <span className="w-24 shrink-0 font-semibold">{d.day}</span>
                      <span className="h-3 grow overflow-hidden rounded-full bg-soft" role="img" aria-label={`${formatKsh(d.revenue)}`}>
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(2, (d.revenue / maxDay) * 100)}%` }} />
                      </span>
                      <span className="w-28 shrink-0 text-right">{formatKsh(d.revenue)} <span className="text-muted">· {d.orders}</span></span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <h3 className="mb-3 text-xl">Top resources</h3>
                  <TableWrap><thead className="border-b border-border"><tr><th className={th}>Resource</th><th className={th}>Sales</th><th className={th}>Revenue</th></tr></thead>
                    <tbody className="divide-y divide-border">{rep.top.map((t) => <tr key={t.id}><td className={td}>{t.title}</td><td className={td}>{t.sales}</td><td className={`${td} whitespace-nowrap`}>{formatKsh(t.revenue)}</td></tr>)}</tbody></TableWrap>
                </div>
                <div>
                  <h3 className="mb-3 text-xl">By resource type</h3>
                  <TableWrap><thead className="border-b border-border"><tr><th className={th}>Type</th><th className={th}>Sales</th><th className={th}>Revenue</th></tr></thead>
                    <tbody className="divide-y divide-border">{rep.categories.map((c) => <tr key={c.name}><td className={td}>{c.name}</td><td className={td}>{c.sales}</td><td className={`${td} whitespace-nowrap`}>{formatKsh(c.revenue)}</td></tr>)}</tbody></TableWrap>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
