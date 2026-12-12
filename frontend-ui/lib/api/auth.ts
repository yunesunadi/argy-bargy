import "server-only";
import { apiPost } from "./client";

type Token = { access_token: string };

/** 401 and 404 both mean the email or password is wrong. */
export async function requestLogin(email: string, password: string) {
  // This endpoint follows the OAuth2 standard: a form with a "username".
  const body = new URLSearchParams({ username: email, password });
  return (await apiPost<Token>("user-service", "/login", body)).access_token;
}

/** 409 means the email is taken, 422 that the service rejected it. */
export async function requestRegister(user: {
  name: string;
  email: string;
  password: string;
}) {
  return (await apiPost<Token>("user-service", "/register", user)).access_token;
}
