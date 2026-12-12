import "server-only";
import { ApiError } from "./api/client";

/** Loads the row whose ID is in the URL, or gives null when there is none. */
export async function findById<Row>(
  idFromUrl: string,
  load: (id: number) => Promise<Row>,
): Promise<Row | null> {
  // Anyone can type anything in the URL. 2147483647 is PostgreSQL's limit.
  const id = Number(idFromUrl);
  if (!/^\d+$/.test(idFromUrl) || id > 2_147_483_647) return null;

  try {
    return await load(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
