import type { LucideIcon } from "lucide-react";

type Props = {
  icon: LucideIcon;
  title: string;
  description: string;
  children?: React.ReactNode;
  tone?: "neutral" | "error";
};

export function EmptyState({ icon: Icon, title, description, children, tone = "neutral" }: Props) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center" role={tone === "error" ? "alert" : undefined}>
      <span
        className={`grid size-14 place-items-center rounded-2xl ${tone === "error" ? "bg-danger/10 text-danger" : "bg-soft text-primary"}`}
      >
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-xl">{title}</h2>
      <p className="mt-2 max-w-md text-muted">{description}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
