"use server"; // every export here can be called by the browser

import { ApiError } from "@/lib/api/client";
import { createQuestion } from "@/lib/api/questions";
import { MAX_BODY, MAX_TAGS, MAX_TITLE } from "@/lib/post-limits";
import { getSession } from "@/lib/session";

/** What the action tells the Ask form. */
export type AskState = {
  /** Where the new question is. Only set when posting worked. */
  postedTo?: string;
  message?: string;
  loggedOut?: boolean;
  errors: { title?: string; body?: string; tags?: string };
  title?: string;
};

export async function askQuestion(
  _previous: AskState,
  form: FormData,
): Promise<AskState> {
  const title = String(form.get("title") ?? "").trim();
  // Browsers send line breaks in forms as \r\n, which would count as two.
  const body = String(form.get("body") ?? "").replaceAll("\r\n", "\n").trim();
  const tags = [...new Set(form.getAll("tags").map(Number))];

  // Not a redirect to the login page: that would throw away the text.
  const session = await getSession();
  if (!session) return { loggedOut: true, errors: {}, title };

  const errors: AskState["errors"] = {};
  if (!title) errors.title = "Enter a title.";
  else if (title.length > MAX_TITLE) {
    errors.title = `Use at most ${MAX_TITLE} characters. This has ${title.length}.`;
  }
  if (!body) errors.body = "Describe your question.";
  else if (body.length > MAX_BODY) {
    errors.body = `Use at most ${MAX_BODY.toLocaleString("en")} characters. This has ${body.length.toLocaleString("en")}.`;
  }
  if (tags.length === 0 || !tags.every(Number.isSafeInteger)) {
    errors.tags = "Choose at least one tag.";
  } else if (tags.length > MAX_TAGS) {
    errors.tags = `Choose at most ${MAX_TAGS} tags.`;
  }
  if (Object.keys(errors).length > 0) {
    return {
      message: "Fix the fields below, then try again. Your text is still here.",
      errors,
      title,
    };
  }

  try {
    const id = await createQuestion(
      { title, body, tags },
      session.token,
    );
    return { postedTo: `/questions/${id}`, errors: {} };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 401) return { loggedOut: true, errors: {}, title };
    console.error(error.message);
    return {
      message:
        "Something went wrong on our side. Your text is still here, so try again in a minute.",
      errors: {},
      title,
    };
  }
}
