import "server-only";
import { apiDelete, apiGet, apiGetShared, apiPost, apiPut } from "./client";
import type { Tag } from "./tags";

export type Question = {
  id: number;
  title: string;
  body: string;
  author_id: number;
  tags: Tag[];
  created_at: string;
  updated_at: string;
};

/** Newest first. Without a limit, returns every match. */
export function getQuestions(params: {
  search?: string;
  limit?: number;
  skip?: number;
}) {
  return apiGetShared<Question[]>("questions", "/questions/", params);
}

export function getQuestionCount(search?: string) {
  return apiGetShared<number>("questions", "/questions/count", { search });
}

/**
 * Newest first. Not cached: a new answer takes a question off this list, and
 * answers don't empty the cache.
 */
export function getUnansweredQuestions(params: {
  search: string;
  limit: number;
  skip: number;
}) {
  return apiGet<Question[]>("question-service", "/questions/unanswered", params);
}

export function getUnansweredCount(search: string) {
  return apiGet<number>("question-service", "/questions/unanswered/count", {
    search,
  });
}

/** The questions with one tag, newest first. */
export function getTaggedQuestions(
  tagId: number,
  params: { limit: number; skip: number },
) {
  return apiGetShared<Question[]>("questions", `/questions/tagged/${tagId}`, params);
}

export function getTaggedCount(tagId: number) {
  return apiGetShared<number>("questions", `/questions/tagged/${tagId}/count`);
}

/** In no particular order. Deleted questions are left out. */
export function getQuestionsByIds(ids: number[]) {
  return apiGetShared<Question[]>("questions", "/questions/by_ids", { ids });
}

/** Newest first. */
export function getQuestionsByAuthor(authorId: number) {
  return apiGetShared<Question[]>("questions", `/questions/author/${authorId}`);
}

/** How many questions each of these users asked. */
export function getQuestionCounts(authorIds: number[]) {
  return apiGetShared<Record<number, number>>(
    "questions",
    "/questions/count_by_author_ids",
    { author_ids: authorIds },
  );
}

export function getQuestion(id: number) {
  return apiGetShared<Question>("questions", `/questions/${id}`);
}

/** What the author fills in. `tags` are tag IDs. */
export type QuestionInput = { title: string; body: string; tags: number[] };

/** Returns the new question's ID. */
export async function createQuestion(
  question: QuestionInput,
  token: string,
) {
  const created = await apiPost<{ id: number }>(
    "question-service",
    "/questions/",
    question,
    token,
  );
  return created.id;
}

/** The service refuses with a 403 when the token isn't the author's. */
export function updateQuestion(
  id: number,
  question: QuestionInput,
  token: string,
) {
  return apiPut<unknown>("question-service", `/questions/${id}`, question, token);
}

export function removeQuestion(id: number, token: string) {
  return apiDelete("question-service", `/questions/${id}`, token);
}
