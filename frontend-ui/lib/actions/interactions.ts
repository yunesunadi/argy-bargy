"use server"; // every export here can be called by the browser

import {
  createBookmark,
  createVote,
  type Entity,
  getUserBookmark,
  getUserVotes,
  removeBookmark,
  removeVote,
  updateVote,
  type VoteType,
} from "@/lib/api/interactions";
import { changeAsUser, type ChangeState, checkId } from "./change";

// These actions say what the result should be ("a vote for"), not what to do
// ("add a vote"). Sending the same one twice is then harmless. They also look
// up the vote or bookmark themselves, so the browser never sends its ID.

/** Null takes the vote back. */
export async function setVote(
  entity: Entity,
  postId: number,
  type: VoteType | null,
): Promise<ChangeState> {
  checkId(postId);
  return changeAsUser(async ({ userId, token }) => {
    const [current] = await getUserVotes(entity, [postId], userId);
    if (!current) {
      if (type) await createVote({ entity, entity_id: postId, type }, token);
    } else if (!type) await removeVote(current.id, token);
    else if (type !== current.type) await updateVote(current.id, type, token);
  });
}

export async function setBookmark(
  questionId: number,
  bookmarked: boolean,
): Promise<ChangeState> {
  checkId(questionId);
  return changeAsUser(async ({ userId, token }) => {
    const current = await getUserBookmark(questionId, userId);
    if (bookmarked && !current) await createBookmark(questionId, token);
    if (!bookmarked && current) await removeBookmark(current.id, token);
  });
}
