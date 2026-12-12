import "server-only";
import { refresh } from "next/cache";
import { ApiError } from "@/lib/api/client";
import { getSession } from "@/lib/session";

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
 * Checks the login, makes one change and refreshes the page. The backend
 * compares the token's user with the author, so a request for someone else's
 * post fails there with a 403, even when it didn't come from our buttons.
 */
export async function changeAsUser(
  change: (token: string) => Promise<unknown>,
): Promise<ChangeState> {
  const session = await getSession();
  if (!session) return { loggedOut: true };

  try {
    await change(session.token);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return explain(error);
  }

  // The server makes the current page again, and the new version travels back
  // in the same response as this result.
  refresh();
  return { done: true };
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
