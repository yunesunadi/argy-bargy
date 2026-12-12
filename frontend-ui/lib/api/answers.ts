import "server-only";
import { apiGet } from "./client";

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
