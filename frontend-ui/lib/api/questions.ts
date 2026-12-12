import "server-only";
import { apiGet } from "./client";

export function getQuestionCount() {
  return apiGet<number>("question-service", "/questions/count");
}
