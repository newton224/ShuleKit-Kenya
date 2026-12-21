import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function StatCard({ label, value, hint, tone = "neutral" }: { label: string; value: string; hint?: string; tone?: "neutral" | "warning" }) {
  return (
    <div className={`card p-4 sm:p-5 ${tone === "warning" ? "border-warning/60" : ""}`}>
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

const BADGE: Record<string, string> = {
  paid: "bg-success/15 text-success",
  success: "bg-success/15 text-success",
  published: "bg-success/15 text-success",
  active: "bg-success/15 text-success",
  pending: "bg-warning/15 text-warning",
  initiated: "bg-warning/15 text-warning",
  awaiting_payment: "bg-warning/15 text-warning",
  draft: "bg-soft text-muted",
  created: "bg-soft text-muted",
  pending_review: "bg-warning/15 text-warning",
  unpublished: "bg-soft text-muted",
  failed: "bg-danger/15 text-danger",
  cancelled: "bg-danger/15 text-danger",
  timeout: "bg-danger/15 text-danger",
  suspended: "bg-danger/15 text-danger",
  completed: "bg-success/15 text-success",
};

export function StatusBadge({ value }: { value: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[value] ?? "bg-soft text-muted"}`}>{value.replace(/_/g, " ")}</span>;
}

export function Pager({ page, total, pageSize, basePath, params = {} }: { page: number; total: number; pageSize: number; basePath: string; params?: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const href = (p: number) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
    if (p > 1) qs.set("page", String(p));
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const cls = "inline-flex min-h-10 items-center gap-1 rounded-xl border border-border bg-surface px-3.5 text-sm font-semibold hover:border-primary";
  return (
    <nav aria-label="Pagination" className="mt-5 flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={href(page - 1)} className={cls}>
          <ChevronLeft className="size-4" aria-hidden="true" /> Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted">
        Page {page} of {pages} · {total.toLocaleString("en-KE")} total
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className={cls}>
          Next <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

/** Horizontally scrollable table wrapper so wide admin tables work on phones. */
export function TableWrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[40rem] text-left text-sm">{children}</table>
    </div>
  );
}
export const th = "px-4 py-3 text-xs font-bold tracking-wide text-muted uppercase";
export const td = "px-4 py-3 align-top";

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" }).format(d);
}

export function FilterLinks({ basePath, param, options, current, params = {} }: { basePath: string; param: string; options: { value: string; label: string }[]; current?: string; params?: Record<string, string | undefined> }) {
  const href = (value: string) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== param) qs.set(k, v);
    if (value) qs.set(param, value);
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
      {options.map((o) => {
        const active = (current ?? "") === o.value;
        return (
          <Link key={o.value || "all"} href={href(o.value)} aria-current={active ? "true" : undefined} className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${active ? "border-primary bg-primary text-on-primary" : "border-border bg-surface hover:border-primary"}`}>
            {o.label}
          </Link>
        );
      })}
    </div>
  );
}
