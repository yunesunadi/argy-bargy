import "server-only";
import { apiDelete, apiGet, apiPost } from "./client";

export type Entity = "question" | "answer";
export type VoteStats = { upvotes_count: number; downvotes_count: number };

export async function getVoteStats(entity: Entity, ids: number[]) {
  const stats = await apiGet<Partial<Record<Entity, Record<number, VoteStats>>>>(
    "interaction-service",
    "/votes/stats_by_entity_ids",
    { entity, entity_ids: ids },
  );
  return stats[entity] ?? {};
}

export type Comment = {
  id: number;
  body: string;
  entity_id: number;
  author_id: number;
  created_at: string;
};

/** Comments on all of these posts, newest first. `ids` must not be empty. */
export function getComments(entity: Entity, ids: number[]) {
  return apiGet<Comment[]>("interaction-service", "/comments/", {
    entity,
    entity_ids: ids,
  });
}

export async function getBookmarkCount(questionId: number) {
  const stats = await apiGet<Record<number, { bookmarks_count: number }>>(
    "interaction-service",
    "/bookmarks/stats_by_question_ids",
    { question_ids: [questionId] },
  );
  return stats[questionId]?.bookmarks_count ?? 0;
}

export function createComment(
  comment: { entity: Entity; entity_id: number; body: string },
  token: string,
) {
  return apiPost<Comment>("interaction-service", "/comments/", comment, token);
}

/** The service refuses with a 403 when the token isn't the author's. */
export function removeComment(id: number, token: string) {
  return apiDelete("interaction-service", `/comments/${id}`, token);
}
