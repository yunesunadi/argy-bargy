"use client"; // reacts to clicks before the server has answered

import { SmallProblem } from "@/components/forms/small-problem";
import { useInstantChange } from "@/components/forms/use-instant-change";
import { TogglePill } from "@/components/ui/toggle-pill";
import { setVote } from "@/lib/actions/interactions";
import type { Entity, VoteStats, VoteType } from "@/lib/api/interactions";

type Votes = VoteStats & { mine: VoteType | null };

export function VoteButtons(props: {
  entity: Entity;
  postId: number;
  votes: Votes;
}) {
  const { entity, postId } = props;
  const { shown, problem, change } = useInstantChange(props.votes);

  function vote(side: VoteType) {
    // Clicking your own vote again takes it back.
    const type = shown.mine === side ? null : side;
    change(withVote(shown, type), () => setVote(entity, postId, type));
  }

  return (
    <>
      <TogglePill
        purpose="Vote"
        count={shown.upvotes_count}
        word="for"
        icon="M12 19V5M6 11l6-6 6 6"
        pressed={shown.mine === "up"}
        onClick={() => vote("up")}
      />
      <TogglePill
        purpose="Vote"
        count={shown.downvotes_count}
        word="against"
        icon="M12 5v14M6 13l6 6 6-6"
        pressed={shown.mine === "down"}
        onClick={() => vote("down")}
      />
      <SmallProblem state={problem} title="Your vote wasn't saved." />
    </>
  );
}

/** The numbers after this user's vote becomes `type`. */
function withVote(votes: Votes, type: VoteType | null): Votes {
  const change = (side: VoteType) =>
    Number(type === side) - Number(votes.mine === side);
  return {
    upvotes_count: votes.upvotes_count + change("up"),
    downvotes_count: votes.downvotes_count + change("down"),
    mine: type,
  };
}
