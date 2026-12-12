import "server-only";
import { apiGet, apiPost, apiPut } from "./client";

export type Tag = { id: number; name: string; description: string };

/** A tag on its own also says who created it. */
export type TagWithOwner = Tag & { user_id: number; updated_at: string };

/** Newest first. Without a limit, returns every match. */
export function getTags(params: {
  search?: string;
  limit?: number;
  skip?: number;
}) {
  return apiGet<TagWithOwner[]>("question-service", "/tags/", params);
}

export function getTagCount(search?: string) {
  return apiGet<number>("question-service", "/tags/count", { search });
}

export function getTag(id: number) {
  return apiGet<TagWithOwner>("question-service", `/tags/${id}`);
}

/** The service refuses with a 409 when the name is taken. */
export function createTag(
  tag: { name: string; description: string },
  token: string,
) {
  return apiPost<TagWithOwner>("question-service", "/tags/", tag, token);
}

/** A tag's name can't change. A 403 means the token isn't its creator's. */
export function updateTag(id: number, description: string, token: string) {
  return apiPut<unknown>("question-service", `/tags/${id}`, { description }, token);
}
