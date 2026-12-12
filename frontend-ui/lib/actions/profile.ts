"use server"; // every export here can be called by the browser

import {
  checkNewPassword,
  EMAIL_HINT,
  isEmail,
  MAX_ABOUT_ME,
  MAX_NAME,
  MAX_SHORT_TEXT,
  MAX_WEBSITE,
} from "@/lib/account-rules";
import { ApiError, type SharedData } from "@/lib/api/client";
import { updateDetails, updateEmail, updatePassword } from "@/lib/api/users";
import { webUrl } from "@/lib/profile-links";
import { getSession, type Session } from "@/lib/session";
import { changeAndRefresh, readText, tooLong } from "./change";

/** What an action tells its form. Never put a password in `values`. */
export type ProfileState = {
  done?: boolean;
  message?: string;
  loggedOut?: boolean;
  /** Mistakes, by the name of the field. */
  errors: Partial<Record<string, string>>;
  /** What was saved, when that differs from what was typed. */
  values?: Partial<Record<string, string>>;
};

const WRONG_PASSWORD = "This isn't your current password.";

export async function saveDetails(form: FormData): Promise<ProfileState> {
  if (!(await getSession())) return { loggedOut: true, errors: {} };

  const name = readText(form, "name");
  const position = readText(form, "position");
  const location = readText(form, "location");
  const about_me = readText(form, "about_me");
  const github = readText(form, "github");
  const x = readText(form, "x");
  const typedWebsite = readText(form, "website");
  // "example.com" is saved as "https://example.com".
  const website = typedWebsite && webUrl(typedWebsite);

  const errors: ProfileState["errors"] = {
    name: name ? tooLong(name, MAX_NAME) : "Enter your name.",
    position: tooLong(position, MAX_SHORT_TEXT),
    location: tooLong(location, MAX_SHORT_TEXT),
    about_me: tooLong(about_me, MAX_ABOUT_ME),
    website: website
      ? tooLong(website.href, MAX_WEBSITE)
      : website === null
        ? "Enter a web address, like https://example.com."
        : undefined,
    github: tooLong(github, MAX_SHORT_TEXT),
    x: tooLong(x, MAX_SHORT_TEXT),
  };
  if (Object.values(errors).some(Boolean)) return { errors };

  const href = website ? website.href : "";
  const state = await save(({ token }) =>
    updateDetails(
      {
        name,
        position: position || null,
        location: location || null,
        about_me: about_me || null,
        website: href || null,
        github: github || null,
        x: x || null,
      },
      token,
    ),
    {},
    "users",
  );
  return state.done ? { ...state, values: { website: href } } : state;
}

export async function saveEmail(form: FormData): Promise<ProfileState> {
  if (!(await getSession())) return { loggedOut: true, errors: {} };

  const email = readText(form, "email");
  const password = readPassword(form, "password");
  const errors: ProfileState["errors"] = {};
  if (!isEmail(email)) errors.email = EMAIL_HINT;
  if (!password) errors.password = "Enter your current password.";
  if (Object.keys(errors).length > 0) return { errors };

  return save(({ token }) => updateEmail({ email, password }, token), {
    403: { password: WRONG_PASSWORD },
    409: { email: "This email is already registered." },
    422: { email: EMAIL_HINT },
  });
}

export async function savePassword(form: FormData): Promise<ProfileState> {
  if (!(await getSession())) return { loggedOut: true, errors: {} };

  const old_password = readPassword(form, "old_password");
  const password = readPassword(form, "password");
  const errors: ProfileState["errors"] = checkNewPassword(
    password,
    readPassword(form, "confirm"),
  );
  if (!old_password) errors.old_password = "Enter your current password.";
  if (Object.keys(errors).length > 0) return { errors };

  return save(({ token }) => updatePassword({ old_password, password }, token), {
    403: { old_password: WRONG_PASSWORD },
  });
}

/**
 * Saves, then makes the page again, so a new name also shows in the header.
 * `changed` is the cached data to empty. The email isn't in it.
 * `mistakes` says which replies of user-service belong under a field.
 */
async function save(
  change: (session: Session) => Promise<unknown>,
  mistakes: Partial<Record<number, ProfileState["errors"]>> = {},
  changed?: SharedData,
): Promise<ProfileState> {
  let errors: ProfileState["errors"] | undefined;
  const state = await changeAndRefresh(async (session) => {
    try {
      await change(session);
    } catch (error) {
      if (error instanceof ApiError && error.status !== null) {
        errors = mistakes[error.status];
      }
      throw error;
    }
  }, changed);
  return errors ? { errors } : { ...state, errors: {} };
}

/** Unlike readText, this keeps spaces: they can be part of a password. */
function readPassword(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}
