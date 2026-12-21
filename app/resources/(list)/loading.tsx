export default function Loading() {
  return (
    <div className="container-page py-10" role="status" aria-label="Loading resources">
      <div className="h-10 w-72 max-w-full animate-pulse rounded-xl bg-soft" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[18.5rem_1fr]">
        <div className="hidden h-[34rem] animate-pulse rounded-2xl bg-soft lg:block" />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card overflow-hidden">
              <div className="aspect-[4/3] animate-pulse bg-soft" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-1/3 animate-pulse rounded bg-soft" />
                <div className="h-5 w-4/5 animate-pulse rounded bg-soft" />
                <div className="h-5 w-1/4 animate-pulse rounded bg-soft" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Loading resources…</span>
    </div>
  );
}
