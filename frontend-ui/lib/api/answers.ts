import "server-only";
import { apiDelete, apiGet, apiPost, apiPut } from "./client";

export type AnswerStats = { answers_count: number; has_right_answer: boolean };

export function getAnswerStats(questionIds: number[]) {
  return apiGet<Record<number, AnswerStats>>(
    "answer-service",
    "/answers/stats_by_question_ids",
    { question_ids: questionIds },
  );
}

/** The question ID of every answer, so an ID can appear more than once. */
export function getAnsweredQuestionIds() {
  return apiGet<number[]>("answer-service", "/answers/question_ids_list");
}

export type Answer = {
  id: number;
  body: string;
  question_id: number;
  author_id: number;
  created_at: string;
  updated_at: string;
};

/** Newest first. */
export function getAnswers(questionId: number) {
  return apiGet<Answer[]>("answer-service", "/answers/", {
    question_id: questionId,
  });
}

/** In no particular order. Deleted answers are left out. */
export function getAnswersByIds(ids: number[]) {
  return apiGet<Answer[]>("answer-service", "/answers/by_ids", { ids });
}

/** Newest first. */
export function getAnswersByAuthor(authorId: number) {
  return apiGet<Answer[]>("answer-service", `/answers/author/${authorId}`);
}

/** How many answers each of these users wrote. */
export function getAnswerCounts(authorIds: number[]) {
  return apiGet<Record<number, number>>(
    "answer-service",
    "/answers/count_by_author_ids",
    { author_ids: authorIds },
  );
}

/** The answers this user accepted on their own questions. */
export function getAcceptancesByUser(userId: number) {
  return apiGet<{ answer_id: number; created_at: string }[]>(
    "answer-service",
    "/right_answers/by_user_id",
    { user_id: userId },
  );
}

/**
 * Which of these answers are accepted. `id` belongs to the acceptance itself,
 * not to the answer. `answerIds` must not be empty.
 */
export function getAcceptances(answerIds: number[]) {
  return apiGet<{ id: number; answer_id: number }[]>(
    "answer-service",
    "/right_answers/by_answer_ids",
    { answer_ids: answerIds },
  );
}

/** Replaces an earlier acceptance. Only the question's author may do this. */
export function createAcceptance(answerId: number, token: string) {
  return apiPost<unknown>(
    "answer-service",
    "/right_answers/",
    { answer_id: answerId },
    token,
  );
}

export function removeAcceptance(id: number, token: string) {
  return apiDelete("answer-service", `/right_answers/${id}`, token);
}

/** Returns the new answer's ID. */
export async function createAnswer(
  answer: { question_id: number; body: string },
  token: string,
) {
  const created = await apiPost<{ id: number }>(
    "answer-service",
    "/answers/",
    answer,
    token,
  );
  return created.id;
}

/** The service refuses with a 403 when the token isn't the author's. */
export function updateAnswer(id: number, body: string, token: string) {
  return apiPut<Answer>("answer-service", `/answers/${id}`, { body }, token);
}

export function removeAnswer(id: number, token: string) {
  return apiDelete("answer-service", `/answers/${id}`, token);
}
