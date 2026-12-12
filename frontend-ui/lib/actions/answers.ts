"use server"; // every export here can be called by the browser

import {
  createAcceptance,
  createAnswer,
  getAcceptances,
  removeAcceptance,
  removeAnswer,
  updateAnswer,
} from "@/lib/api/answers";
import { MAX_BODY } from "@/lib/post-limits";
import {
  changeAndRefresh,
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
  const state = await changeAndRefresh(async ({ token }) => {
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
  return changeAndRefresh(({ token }) => updateAnswer(answerId, body, token));
}

export async function deleteAnswer(answerId: number): Promise<ChangeState> {
  checkId(answerId);
  return changeAndRefresh(({ token }) => removeAnswer(answerId, token));
}

/**
 * Accepts the answer, or takes that back. No refresh: that would sort the
 * answers again, and they would jump while someone is reading.
 */
export async function setAccepted(
  answerId: number,
  accepted: boolean,
): Promise<ChangeState> {
  checkId(answerId);
  return changeAsUser(async ({ token }) => {
    const [current] = await getAcceptances([answerId]);
    if (accepted && !current) await createAcceptance(answerId, token);
    if (!accepted && current) await removeAcceptance(current.id, token);
  });
}

function checkBody(body: string) {
  return body ? tooLong(body, MAX_BODY) : "Write your answer.";
}
