import Link from "next/link";
import { FileText } from "lucide-react";
import { formatDate, formatFileSize } from "@/lib/format";
import { DownloadButton } from "@/components/dashboard/download-button";
import type { DownloadRow, PurchaseRow } from "@/lib/dashboard-data";

export function PurchaseList({ rows }: { rows: PurchaseRow[] }) {
  return (
    <ul className="card divide-y divide-border">
      {rows.map((p) => (
        <li key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-primary">
              <FileText className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <Link href={`/resources/${p.resource.slug}`} className="font-display text-lg leading-snug font-bold hover:text-primary">
                {p.resource.title}
              </Link>
              <p className="mt-0.5 text-sm text-muted">
                {p.resource.category.name} · {p.resource.grade.name} · {p.resource.file_format.toUpperCase()} · {formatFileSize(p.resource.file_size)}
              </p>
              <p className="text-sm text-muted">Purchased {formatDate(p.purchased_at)}</p>
            </div>
          </div>
          <DownloadButton resourceId={p.resource.id} title={p.resource.title} />
        </li>
      ))}
    </ul>
  );
}

export function DownloadList({ rows }: { rows: DownloadRow[] }) {
  return (
    <ul className="card divide-y divide-border">
      {rows.map((d) => (
        <li key={d.id} className="flex items-center justify-between gap-4 p-4 sm:p-5">
          <div className="min-w-0">
            {d.resource ? (
              <Link href={`/resources/${d.resource.slug}`} className="font-semibold hover:text-primary">
                {d.resource.title}
              </Link>
            ) : (
              <span className="font-semibold">Resource no longer available</span>
            )}
            {d.resource && <p className="text-sm text-muted">{d.resource.file_format.toUpperCase()}</p>}
          </div>
          <p className="shrink-0 text-sm text-muted">{formatDate(d.downloaded_at)}</p>
        </li>
      ))}
    </ul>
  );
}
