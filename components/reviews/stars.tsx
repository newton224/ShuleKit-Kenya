import { Star } from "lucide-react";

export function Stars({ value, className = "size-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${className} ${n <= Math.round(value) ? "fill-accent text-accent" : "text-border"}`} aria-hidden="true" />
      ))}
    </span>
  );
}
