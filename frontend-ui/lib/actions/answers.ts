"use server"; // every export here can be called by the browser

import { createAnswer, removeAnswer, updateAnswer } from "@/lib/api/answers";
import { MAX_BODY } from "@/lib/post-limits";
import {
  changeAsUser,
  type ChangeState,
  checkId,
  readText,
  tooLong,
} from "./change";

export type AnswerState = ChangeState & { answerId?: number };

export async function postAnswer(
  questionId: number,
  form: FormData,
): Promise<AnswerState> {
  checkId(questionId);
  const body = readText(form, "body");
  const error = checkBody(body);
  if (error) return { error };

  let answerId: number | undefined;
  const state = await changeAsUser(async (token) => {
    answerId = await createAnswer({ question_id: questionId, body }, token);
  });
  return { ...state, answerId };
}

export async function saveAnswer(
  answerId: number,
  form: FormData,
): Promise<AnswerState> {
  checkId(answerId);
  const body = readText(form, "body");
  const error = checkBody(body);
  if (error) return { error };
  return changeAsUser((token) => updateAnswer(answerId, body, token));
}

export async function deleteAnswer(answerId: number): Promise<ChangeState> {
  checkId(answerId);
  return changeAsUser((token) => removeAnswer(answerId, token));
}

function checkBody(body: string) {
  return body ? tooLong(body, MAX_BODY) : "Write your answer.";
}
