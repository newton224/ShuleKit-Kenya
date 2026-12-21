import Link from "next/link";
import { Eye } from "lucide-react";
import { Price } from "@/components/price";
import { ResourceCover } from "@/components/resource-cover";
import { termName } from "@/lib/taxonomy";
import type { Resource } from "@/types/resource";

export function ResourceCard({ resource, priority = false }: { resource: Resource; priority?: boolean }) {
  const href = `/resources/${resource.slug}`;
  return (
    <article className="card group flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-pop">
      <Link href={href} tabIndex={-1} aria-hidden="true">
        <ResourceCover resource={resource} priority={priority} />
      </Link>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="badge">{resource.category.name}</span>
          <span className="text-sm text-muted">
            {resource.grade.name}
            {resource.subject ? ` · ${resource.subject.name}` : ""} · {termName(resource.term)}
          </span>
        </div>
        <h3 className="mt-2.5 text-lg leading-snug">
          <Link href={href} className="hover:text-primary">
            {resource.title}
          </Link>
        </h3>
        <div className="mt-auto pt-4">
          <Price price={resource.price} compareAt={resource.compare_at_price} />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link href={`${href}#preview`} className="btn btn-outline btn-sm">
              <Eye className="size-4" aria-hidden="true" />
              Preview
            </Link>
            <Link href={href} className="btn btn-primary btn-sm">
              View details
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
