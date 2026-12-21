import { Search } from "lucide-react";

type Props = {
  defaultValue?: string;
  size?: "md" | "lg";
  autoFocus?: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
};

/** Plain GET form: works without JavaScript and is fully server-rendered. */
export function SearchForm({
  defaultValue = "",
  size = "md",
  autoFocus = false,
  placeholder = "Search by title, grade, subject or keyword",
  className = "",
  id = "resource-search",
}: Props) {
  const large = size === "lg";
  return (
    <form action="/resources" method="get" role="search" className={`flex w-full gap-2 ${className}`}>
      <label htmlFor={id} className="sr-only">
        Search resources
      </label>
      <div className="relative flex-1">
        <Search
          className={`pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted ${large ? "size-5" : "size-4.5"}`}
          aria-hidden="true"
        />
        <input
          id={id}
          name="q"
          type="search"
          defaultValue={defaultValue}
          autoFocus={autoFocus}
          maxLength={100}
          autoComplete="off"
          placeholder={placeholder}
          className={`input pl-11 ${large ? "min-h-14 text-lg" : ""}`}
        />
      </div>
      <button type="submit" className={`btn btn-primary ${large ? "min-h-14 px-7 text-base" : ""}`}>
        Search
      </button>
    </form>
  );
}
