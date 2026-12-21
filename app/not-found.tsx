import Link from "next/link";
import { SearchForm } from "@/components/search-form";

export default function NotFound() {
  return (
    <div className="container-page py-20 text-center">
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">We couldn&apos;t find that page</h1>
      <p className="mx-auto mt-4 max-w-lg text-lg text-muted">The page may have moved, or the resource may no longer be available. Try searching instead.</p>
      <div className="mx-auto mt-8 max-w-xl">
        <SearchForm id="notfound-search" />
      </div>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/" className="btn btn-outline">
          Home
        </Link>
        <Link href="/resources" className="btn btn-primary">
          Browse resources
        </Link>
      </div>
    </div>
  );
}
