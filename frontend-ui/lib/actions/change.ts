import "server-only";
import { refresh, updateTag } from "next/cache";
import { ApiError, type SharedData } from "@/lib/api/client";
import { getSession, type Session } from "@/lib/session";

/** What an action tells the form or button that called it. */
export type ChangeState = {
  done?: boolean;
  /** The form is wrong: shown under the field. */
  error?: string;
  /** Something else went wrong: shown above the form. */
  message?: string;
  loggedOut?: boolean;
};

/**
 * Checks the login and makes one change. The backend
 * compares the token's user with the author, so a request for someone else's
 * post fails there with a 403, even when it didn't come from our buttons.
 */
export async function changeAsUser(
  change: (session: Session) => Promise<unknown>,
): Promise<ChangeState> {
  const session = await getSession();
  if (!session) return { loggedOut: true };

  try {
    await change(session);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return explain(error);
  }

  return { done: true };
}

/**
 * Like changeAsUser, but the server also makes the current page again. The new
 * version travels back in the same response as this result. `changed` names the
 * cached data that is now out of date, if any.
 */
export async function changeAndRefresh(
  change: (session: Session) => Promise<unknown>,
  changed?: SharedData,
): Promise<ChangeState> {
  const state = await changeAsUser(change);
  if (state.done) {
    if (changed) updateTag(changed);
    refresh();
  }
  return state;
}

function explain(error: ApiError): ChangeState {
  if (error.status === 401) return { loggedOut: true };
  if (error.status === 403) {
    return { message: "You can only change what you wrote yourself." };
  }
  if (error.status === 404) {
    return { message: "It has been deleted in the meantime." };
  }
  console.error(error.message);
  return { message: "Something went wrong on our side. Try again in a minute." };
}

/** Browsers send line breaks in forms as \r\n, which would count as two. */
export function readText(form: FormData, name: string) {
  return String(form.get(name) ?? "").replaceAll("\r\n", "\n").trim();
}

export function tooLong(text: string, max: number) {
  if (text.length <= max) return undefined;
  return `Use at most ${max.toLocaleString("en")} characters. This has ${text.length.toLocaleString("en")}.`;
}

/**
 * Anyone can call an action with any value, whatever its TypeScript type says.
 * An ID goes into a backend's address, so it must really be a number.
 */
export function checkId(id: unknown) {
  if (!Number.isSafeInteger(id) || Number(id) < 1) throw new Error("Invalid ID");
}
