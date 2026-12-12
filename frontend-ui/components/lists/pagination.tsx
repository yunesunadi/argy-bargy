import Link from "next/link";

/** The first, last and nearby pages. A null marks a gap: 1 … 4 5 6 … 20. */
function visiblePages(current: number, last: number) {
  const pages: (number | null)[] = [];
  for (let page = 1; page <= last; page++) {
    if (page === 1 || page === last || Math.abs(page - current) <= 1) {
      pages.push(page);
    } else if (pages.at(-1) !== null) {
      pages.push(null);
    }
  }
  return pages;
}

export function Pagination({
  current,
  last,
  hrefFor,
  indent,
}: {
  current: number;
  last: number;
  hrefFor: (page: number) => string;
  /** Lines the numbers up with cards that have an avatar beside them. */
  indent?: boolean;
}) {
  // A single page needs no links, unless the visitor is beyond it.
  if (last < 1 || (last === 1 && current === 1)) return null;

  return (
    <nav
      aria-label="Pages"
      className={`mt-5 flex flex-wrap gap-2 ${indent ? "sm:pl-12" : ""}`}
    >
      {visiblePages(current, last).map((page, index) =>
        page === null ? (
          <span key={`gap-${index}`} aria-hidden className="self-center px-1">
            …
          </span>
        ) : (
          <Link
            key={page}
            href={hrefFor(page)}
            aria-label={`Page ${page}`}
            aria-current={page === current ? "page" : undefined}
            className={`flex size-11 items-center justify-center rounded-full border-2 font-semibold ${
              page === current
                ? "border-(--solid) bg-solid text-on-solid"
                : "border-border bg-surface"
            }`}
          >
            {page}
          </Link>
        ),
      )}
    </nav>
  );
}
