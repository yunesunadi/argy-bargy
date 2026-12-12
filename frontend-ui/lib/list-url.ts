export type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

/** Anyone can type anything in the URL, so fall back to safe values. */
export function readListParams(params: Awaited<SearchParams>) {
  const search = [params.search].flat()[0]?.trim() ?? "";
  const page = Number([params.page].flat()[0]);
  const valid = Number.isInteger(page) && page >= 1 && page <= 1_000_000;
  return { search, page: valid ? page : 1 };
}

/** "/tags", "react", 2 becomes "/tags?search=react&page=2". */
export function listUrl(path: string, search: string, page = 1) {
  const query = new URLSearchParams();
  if (search) query.set("search", search);
  if (page > 1) query.set("page", String(page));
  return query.size > 0 ? `${path}?${query}` : path;
}

/** Which rows to ask a backend for: page 3 of 5 per page skips 10. */
export function pageRange(page: number, size: number) {
  return { limit: size, skip: (page - 1) * size };
}

/** One page of a list, and how many rows the whole list has. */
export type ListPage<Item> = {
  items: Item[];
  total: number;
  /** Details that couldn't be loaded. */
  missing: string[];
};

/** Cuts one page out of a list that was loaded whole. */
export function slicePage<Item>(items: Item[], page: number, size: number) {
  const start = (page - 1) * size;
  return items.slice(start, start + size);
}
