/** Shown in place of a list that has nothing in it. */
export function EmptyList({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="rounded-card bg-surface px-5 py-7">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-1 text-muted">{hint}</p>
    </div>
  );
}

/** For a page number in the URL that is too high. */
export function EmptyPage() {
  return (
    <EmptyList
      title="There's nothing on this page"
      hint="Choose one of the pages below."
    />
  );
}
