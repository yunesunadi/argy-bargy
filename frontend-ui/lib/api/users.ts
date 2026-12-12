import "server-only";
import { apiGet } from "./client";

export type Author = { id: number; name: string };

export async function getAuthors(ids: number[]): Promise<Author[]> {
  const users = await apiGet<Author[]>(
    "user-service",
    "/users/info_by_user_ids",
    { user_ids: ids },
  );
  // The service also returns emails. Keep only what pages may show.
  return users.map(({ id, name }) => ({ id, name }));
}
