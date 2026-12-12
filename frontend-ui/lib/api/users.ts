import "server-only";
import { apiGet } from "./client";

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

export function getAuthors(ids: number[]) {
  return apiGet<Author[]>("user-service", "/users/info_by_user_ids", {
    user_ids: ids,
  });
}

/** Newest members first. */
export function getUsers(params: {
  search?: string;
  limit?: number;
  skip?: number;
}) {
  return apiGet<User[]>("user-service", "/users/", params);
}

export function getUserCount(search?: string) {
  return apiGet<number>("user-service", "/users/count", { search });
}

export function getUser(id: number) {
  return apiGet<User>("user-service", `/users/${id}`);
}
