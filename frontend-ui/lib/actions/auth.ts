"use server"; // every export here can be called by the browser

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { checkNewPassword, EMAIL_HINT, isEmail, MAX_NAME } from "@/lib/account-rules";
import { requestLogin, requestRegister } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { HOME, safeReturnPath } from "@/lib/return-to";
import { createSession, deleteSession } from "@/lib/session";
import { tooLong } from "./change";

/** What an action tells its form. Never put a password in `values`. */
export type AuthState = {
  message?: string;
  errors: { name?: string; email?: string; password?: string; confirm?: string };
  values: { name?: string; email?: string };
};

export async function logIn(
  _previous: AuthState,
  form: FormData,
): Promise<AuthState> {
  const email = text(form, "email").trim();
  const password = text(form, "password");
  const values = { email };

  const errors: AuthState["errors"] = {};
  if (!isEmail(email)) errors.email = EMAIL_HINT;
  if (!password) errors.password = "Enter your password.";
  if (Object.keys(errors).length > 0) return { errors, values };

  let token: string;
  try {
    token = await requestLogin(email, password);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 401 || error.status === 404) {
      // Don't say which one is wrong: that would reveal who has an account.
      return { message: "The email or password is wrong.", errors: {}, values };
    }
    return serviceDown(error, values);
  }

  await createSession(token);
  // redirect() works by throwing, so it must stay outside try/catch.
  redirect(safeReturnPath(form.get("next")));
}

export async function register(
  _previous: AuthState,
  form: FormData,
): Promise<AuthState> {
  const name = text(form, "name").trim();
  const email = text(form, "email").trim();
  const password = text(form, "password");
  const values = { name, email };

  const errors: AuthState["errors"] = checkNewPassword(
    password,
    text(form, "confirm"),
  );
  const nameError = name ? tooLong(name, MAX_NAME) : "Enter your name.";
  if (nameError) errors.name = nameError;
  if (!isEmail(email)) errors.email = EMAIL_HINT;
  if (Object.keys(errors).length > 0) return { errors, values };

  let token: string;
  try {
    token = await requestRegister({ name, email, password });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 409) {
      return { errors: { email: "This email is already registered." }, values };
    }
    if (error.status === 422) return { errors: { email: EMAIL_HINT }, values };
    return serviceDown(error, values);
  }

  updateTag("users"); // the user list has someone new
  await createSession(token);
  redirect(safeReturnPath(form.get("next")));
}

export async function logOut() {
  await deleteSession();
  redirect(HOME);
}

function serviceDown(error: ApiError, values: AuthState["values"]): AuthState {
  console.error(error.message);
  return {
    message: "Something went wrong on our side. Try again in a minute.",
    errors: {},
    values,
  };
}

function text(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}
