import { formatKsh } from "@/lib/format";

export function Price({ price, compareAt, large = false }: { price: number; compareAt?: number | null; large?: boolean }) {
  const onSale = compareAt != null && compareAt > price;
  return (
    <div className="flex items-baseline gap-2">
      <span className={`font-display font-extrabold ${price === 0 ? "text-success" : "text-navy dark:text-foreground"} ${large ? "text-3xl" : "text-lg"}`}>
        {formatKsh(price)}
      </span>
      {onSale && (
        <>
          <span className={`text-muted line-through ${large ? "text-base" : "text-sm"}`}>{formatKsh(compareAt)}</span>
          <span className="rounded-md bg-accent px-1.5 py-0.5 text-xs font-bold text-on-accent">Offer</span>
        </>
      )}
    </div>
  );
}
