import Image from "next/image";
import { CategoryIcon } from "@/components/category-icon";
import { categoryBySlug } from "@/lib/taxonomy";
import { publicStorageUrl } from "@/lib/storage";
import type { Resource } from "@/types/resource";

type Props = {
  resource: Pick<Resource, "title" | "cover_image" | "category" | "grade">;
  priority?: boolean;
  sizes?: string;
  className?: string;
};

/** Uploaded cover when available, otherwise a clean branded cover generated from the resource's own details. */
export function ResourceCover({ resource, priority = false, sizes = "(min-width:1024px) 25vw, (min-width:640px) 45vw, 92vw", className = "" }: Props) {
  const src = publicStorageUrl("covers", resource.cover_image);
  const icon = categoryBySlug(resource.category.slug)?.icon ?? "other";

  return (
    <div className={`relative aspect-[4/3] overflow-hidden bg-soft ${className}`}>
      {src ? (
        <Image src={src} alt={`Cover for ${resource.title}`} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-surface text-primary shadow-card">
            <CategoryIcon icon={icon} className="size-8" />
          </span>
          <span className="font-display text-lg font-extrabold text-navy dark:text-foreground">{resource.grade.name}</span>
          <span className="text-sm font-semibold text-muted">{resource.category.name}</span>
        </div>
      )}
    </div>
  );
}
