import "server-only";
import { apiGet } from "./client";

export type Tag = { id: number; name: string; description: string };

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
  return apiGet<Question[]>("question-service", "/questions/", params);
}

export function getQuestionCount(search?: string) {
  return apiGet<number>("question-service", "/questions/count", { search });
}

export function getQuestion(id: number) {
  return apiGet<Question>("question-service", `/questions/${id}`);
}
