"use server"; // every export here can be called by the browser

import { createComment, type Entity, removeComment } from "@/lib/api/interactions";
import { MAX_COMMENT } from "@/lib/post-limits";
import {
  changeAndRefresh,
  type ChangeState,
  checkId,
  readText,
  tooLong,
} from "./change";

export async function addComment(
  entity: Entity,
  postId: number,
  form: FormData,
): Promise<ChangeState> {
  checkId(postId);
  const body = readText(form, "body");
  const error = body ? tooLong(body, MAX_COMMENT) : "Write your comment.";
  if (error) return { error };
  return changeAndRefresh(({ token }) =>
    createComment({ entity, entity_id: postId, body }, token),
  );
}

export async function deleteComment(commentId: number): Promise<ChangeState> {
  checkId(commentId);
  return changeAndRefresh(({ token }) => removeComment(commentId, token));
}
