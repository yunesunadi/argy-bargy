import "server-only";
import { apiGetShared, apiPost, apiPut } from "./client";

export type Tag = { id: number; name: string; description: string };

/** A tag on its own also says who created it. */
export type TagWithOwner = Tag & { user_id: number; updated_at: string };

/** Newest first. Without a limit, returns every match. */
export function getTags(params: {
  search?: string;
  limit?: number;
  skip?: number;
}) {
  return apiGetShared<TagWithOwner[]>("tags", "/tags/", params);
}

export function getTagCount(search?: string) {
  return apiGetShared<number>("tags", "/tags/count", { search });
}

export function getTag(id: number) {
  return apiGetShared<TagWithOwner>("tags", `/tags/${id}`);
}

/** The service refuses with a 409 when the name is taken. */
export function createTag(
  tag: { name: string; description: string },
  token: string,
) {
  return apiPost<TagWithOwner>("question-service", "/tags/", tag, token);
}

/** A tag's name can't change. A 403 means the token isn't its creator's. */
export function updateTagDescription(id: number, description: string, token: string) {
  return apiPut<unknown>("question-service", `/tags/${id}`, { description }, token);
}
