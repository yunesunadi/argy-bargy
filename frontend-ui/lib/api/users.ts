import "server-only";
import { apiGet, apiGetShared, apiPut } from "./client";

export type Author = { id: number; name: string };

/** What anyone may see about a user. The public endpoints never send emails. */
export type User = Author & {
  location: string | null;
  position: string | null;
  about_me: string | null;
  website: string | null;
  x: string | null;
  github: string | null;
  created_at: string;
};

/** What only the user may see. */
export type OwnUser = User & { email: string };

/** A null empties the field. */
export type ProfileDetails = Pick<
  User,
  "name" | "location" | "position" | "about_me" | "website" | "x" | "github"
>;

export function getAuthors(ids: number[]) {
  return apiGetShared<Author[]>("users", "/users/info_by_user_ids", {
    user_ids: ids,
  });
}

/** Newest members first. */
export function getUsers(params: {
  search?: string;
  limit?: number;
  skip?: number;
}) {
  return apiGetShared<User[]>("users", "/users/", params);
}

export function getUserCount(search?: string) {
  return apiGetShared<number>("users", "/users/count", { search });
}

export function getUser(id: number) {
  return apiGetShared<User>("users", `/users/${id}`);
}

/** The user the token belongs to. */
export function getOwnUser(token: string) {
  return apiGet<OwnUser>("user-service", "/users/me", {}, token);
}

export function updateDetails(details: ProfileDetails, token: string) {
  return apiPut<OwnUser>("user-service", "/users/", details, token);
}

/** 403 means the current password is wrong, 409 that the email is taken. */
export function updateEmail(
  body: { email: string; password: string },
  token: string,
) {
  return apiPut<OwnUser>("user-service", "/users/email", body, token);
}

/** 403 means the old password is wrong. */
export function updatePassword(
  body: { old_password: string; password: string },
  token: string,
) {
  return apiPut<OwnUser>("user-service", "/users/password", body, token);
}
