"use server"; // every export here can be called by the browser

import { ApiError } from "@/lib/api/client";
import { optional } from "@/lib/api/optional";
import { createTag, getTags, updateTagDescription } from "@/lib/api/tags";
import { MAX_TAG_DESCRIPTION, MAX_TAG_NAME } from "@/lib/post-limits";
import { getSession } from "@/lib/session";
import { changeAndRefresh, checkId, readText, tooLong } from "./change";

/** What the action tells the tag form. */
export type TagState = {
  /** Where the tag is. Only set when saving worked. */
  savedTo?: string;
  message?: string;
  loggedOut?: boolean;
  errors: { name?: string; description?: string };
  /** The tag that already has this name. */
  existing?: { id: number; name: string };
};

const MISTAKES = "Fix the fields below, then try again.";

/** Creates a tag, or changes the description when `tagId` is given. */
export async function saveTag(
  tagId: number | undefined,
  form: FormData,
): Promise<TagState> {
  if (tagId !== undefined) checkId(tagId);
  const name = readText(form, "name");
  const description = readText(form, "description");

  if (!(await getSession())) return { loggedOut: true, errors: {} };

  const errors: TagState["errors"] = {};
  if (tagId === undefined) {
    errors.name = name ? tooLong(name, MAX_TAG_NAME) : "Enter a name.";
  }
  errors.description = description
    ? tooLong(description, MAX_TAG_DESCRIPTION)
    : "Describe the tag.";
  if (Object.values(errors).some(Boolean)) return { message: MISTAKES, errors };

  let id = tagId;
  let taken = false;
  const { done, message, loggedOut } = await changeAndRefresh(async ({ token }) => {
    if (id !== undefined) return updateTagDescription(id, description, token);
    try {
      id = (await createTag({ name, description }, token)).id;
    } catch (error) {
      // 409 is the visitor's to fix, so it belongs under the field.
      taken = error instanceof ApiError && error.status === 409;
      throw error;
    }
  }, "tags");
  if (done) return { savedTo: `/tags/${id}`, errors: {} };
  if (taken) {
    return {
      message: MISTAKES,
      errors: { name: "This tag already exists." },
      existing: await findByName(name),
    };
  }
  return { loggedOut, message, errors: {} };
}

/** Only used for a link, so the form also works without it. */
async function findByName(name: string) {
  const tags = await optional(getTags({ search: name }));
  const tag = tags?.find((tag) => tag.name.toLowerCase() === name.toLowerCase());
  return tag && { id: tag.id, name: tag.name };
}
