import "server-only";
import { apiDelete, apiGet, apiPost, apiPut } from "./client";

export type Entity = "question" | "answer";
export type VoteType = "up" | "down";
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

/** Every comment this user wrote on questions, or on answers. */
export function getCommentsByUser(entity: Entity, userId: number) {
  return apiGet<Comment[]>(
    "interaction-service",
    "/comments/entity_and_user_id",
    { entity, user_id: userId },
  );
}

/** Every vote this user gave to questions, or to answers. */
export function getVotesByUser(entity: Entity, userId: number) {
  return apiGet<(Vote & { created_at: string })[]>(
    "interaction-service",
    "/votes/entity_and_user_id",
    { entity, user_id: userId },
  );
}

export function getBookmarksByUser(userId: number) {
  return apiGet<{ question_id: number; created_at: string }[]>(
    "interaction-service",
    "/bookmarks/by_user_id",
    { user_id: userId },
  );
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

export type Vote = { id: number; entity_id: number; type: VoteType };

/** This user's votes on these posts: at most one each. */
export function getUserVotes(entity: Entity, ids: number[], userId: number) {
  return apiGet<Vote[]>(
    "interaction-service",
    "/votes/entity_and_entity_ids_and_user_id",
    { entity, entity_ids: ids, user_id: userId },
  );
}

export function createVote(
  vote: { entity: Entity; entity_id: number; type: VoteType },
  token: string,
) {
  return apiPost<Vote>("interaction-service", "/votes/", vote, token);
}

/** Switches a vote to the other side. */
export function updateVote(id: number, type: VoteType, token: string) {
  return apiPut<Vote>("interaction-service", `/votes/${id}`, { type }, token);
}

export function removeVote(id: number, token: string) {
  return apiDelete("interaction-service", `/votes/${id}`, token);
}

/** Null when this user hasn't bookmarked the question. */
export function getUserBookmark(questionId: number, userId: number) {
  return apiGet<{ id: number } | null>(
    "interaction-service",
    "/bookmarks/question_and_user_id",
    { question_id: questionId, user_id: userId },
  );
}

export function createBookmark(questionId: number, token: string) {
  return apiPost<unknown>(
    "interaction-service",
    "/bookmarks/",
    { question_id: questionId },
    token,
  );
}

export function removeBookmark(id: number, token: string) {
  return apiDelete("interaction-service", `/bookmarks/${id}`, token);
}
