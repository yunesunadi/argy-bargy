"use server"; // every export here can be called by the browser

import { redirect } from "next/navigation";
import {
  createQuestion,
  removeQuestion,
  updateQuestion,
} from "@/lib/api/questions";
import { MAX_BODY, MAX_TAGS, MAX_TITLE } from "@/lib/post-limits";
import { HOME } from "@/lib/return-to";
import { getSession } from "@/lib/session";
import {
  changeAndRefresh,
  type ChangeState,
  checkId,
  readText,
  tooLong,
} from "./change";

/** What the action tells the question form. */
export type QuestionState = {
  /** Where the question is. Only set when saving worked. */
  savedTo?: string;
  message?: string;
  loggedOut?: boolean;
  errors: { title?: string; body?: string; tags?: string };
  title?: string;
};

/** Posts a new question, or changes an old one when `questionId` is given. */
export async function saveQuestion(
  questionId: number | undefined,
  form: FormData,
): Promise<QuestionState> {
  if (questionId !== undefined) checkId(questionId);
  const title = readText(form, "title");
  const body = readText(form, "body");
  const tags = [...new Set(form.getAll("tags").map(Number))];

  // Not a redirect to the login page: that would throw away the text.
  if (!(await getSession())) return { loggedOut: true, errors: {}, title };

  const errors: QuestionState["errors"] = {};
  errors.title = title ? tooLong(title, MAX_TITLE) : "Enter a title.";
  errors.body = body ? tooLong(body, MAX_BODY) : "Describe your question.";
  if (tags.length === 0 || !tags.every(Number.isSafeInteger)) {
    errors.tags = "Choose at least one tag.";
  } else if (tags.length > MAX_TAGS) {
    errors.tags = `Choose at most ${MAX_TAGS} tags.`;
  }
  if (Object.values(errors).some(Boolean)) {
    return {
      message: "Fix the fields below, then try again.",
      errors,
      title,
    };
  }

  let id = questionId;
  const input = { title, body, tags };
  const { done, message, loggedOut } = await changeAndRefresh(async ({ token }) => {
    if (id === undefined) id = await createQuestion(input, token);
    else await updateQuestion(id, input, token);
  }, "questions");
  if (done) return { savedTo: `/questions/${id}`, errors: {} };
  return { loggedOut, message, errors: {}, title };
}

export async function deleteQuestion(questionId: number): Promise<ChangeState> {
  checkId(questionId);
  const state = await changeAndRefresh(
    ({ token }) => removeQuestion(questionId, token),
    "questions",
  );
  if (state.done) redirect(HOME); // this question's page no longer exists
  return state;
}
