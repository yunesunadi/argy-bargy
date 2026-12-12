import type { VoteStats } from "@/lib/api/interactions";

/** "14 for, 2 against", as text. VoteButtons is the version to click. */
export function VoteCount({ votes }: { votes: VoteStats }) {
  return (
    <span>
      <strong className="font-semibold">{votes.upvotes_count}</strong> for,{" "}
      <strong className="font-semibold">{votes.downvotes_count}</strong> against
    </span>
  );
}
