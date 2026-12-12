/**
 * The tabs of a profile, grouped the way the page shows them. A group with
 * several tabs gets a second row. A slug is the last part of the address:
 * /users/4/answers. Summary has none: it is /users/4 itself.
 */
export const tabGroups = [
  { label: "Summary", tabs: [{ slug: null, label: "Summary" }] },
  { label: "Questions", tabs: [{ slug: "questions", label: "Questions" }] },
  { label: "Answers", tabs: [{ slug: "answers", label: "Answers" }] },
  {
    label: "Comments",
    tabs: [
      { slug: "question-comments", label: "On questions" },
      { slug: "answer-comments", label: "On answers" },
    ],
  },
  {
    label: "Votes",
    tabs: [
      { slug: "question-upvotes", label: "For questions" },
      { slug: "question-downvotes", label: "Against questions" },
      { slug: "answer-upvotes", label: "For answers" },
      { slug: "answer-downvotes", label: "Against answers" },
    ],
  },
  { label: "Bookmarks", tabs: [{ slug: "bookmarks", label: "Bookmarks" }] },
  { label: "Accepted", tabs: [{ slug: "right-answers", label: "Accepted" }] },
] as const;

/** "questions", "answers" and the other eight. */
export type TabSlug = Exclude<
  (typeof tabGroups)[number]["tabs"][number]["slug"],
  null
>;

/** Anyone can type anything in the URL, so check it against the list. */
export function isTabSlug(value: string): value is TabSlug {
  return tabGroups.some((group) => group.tabs.some((tab) => tab.slug === value));
}

/** "Questions", or "Comments on questions" for a tab in the second row. */
export function tabTitle(slug: TabSlug) {
  for (const { label, tabs } of tabGroups) {
    const tab = tabs.find((tab) => tab.slug === slug);
    if (tab) {
      return tabs.length > 1 ? `${label} ${tab.label.toLowerCase()}` : label;
    }
  }
  return "";
}

export function tabUrl(userId: number, slug: TabSlug | null) {
  return slug ? `/users/${userId}/${slug}` : `/users/${userId}`;
}
