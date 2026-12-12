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

/** Which of these answers are accepted. `answerIds` must not be empty. */
export async function getAcceptedAnswerIds(answerIds: number[]) {
  const accepted = await apiGet<{ answer_id: number }[]>(
    "answer-service",
    "/right_answers/by_answer_ids",
    { answer_ids: answerIds },
  );
  return accepted.map((row) => row.answer_id);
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
