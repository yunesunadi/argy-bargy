"use client"; // reacts to clicks before the server has answered

import { SmallProblem } from "@/components/forms/small-problem";
import { useInstantChange } from "@/components/forms/use-instant-change";
import { TogglePill } from "@/components/ui/toggle-pill";
import { setBookmark } from "@/lib/actions/interactions";

export function BookmarkButton(props: {
  questionId: number;
  bookmarks: { count: number; mine: boolean };
}) {
  const { shown, problem, change } = useInstantChange(props.bookmarks);

  function toggle() {
    const mine = !shown.mine;
    change({ mine, count: shown.count + (mine ? 1 : -1) }, () =>
      setBookmark(props.questionId, mine),
    );
  }

  return (
    <>
      <TogglePill
        purpose="Bookmark this question"
        count={shown.count}
        word={shown.count === 1 ? "bookmark" : "bookmarks"}
        icon="M7 4h10v16l-5-4-5 4z"
        fillIcon
        pressed={shown.mine}
        onClick={toggle}
      />
      <SmallProblem state={problem} title="Your bookmark wasn't changed." />
    </>
  );
}
