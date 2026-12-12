import "server-only";
import { cache } from "react";
import { ApiError } from "./api/client";
import { getUser } from "./api/users";
import { findById } from "./find-by-id";

/**
 * The user, or null when there is none. cache() lets the layout, the page and
 * the page title share one request.
 */
export const findUser = cache((idFromUrl: string) => findById(idFromUrl, getUser));

/** The title of a profile page: "Thiri Aung" or "Thiri Aung: Answers". */
export async function profileTitle(idFromUrl: string, tab?: string) {
  try {
    const user = await findUser(idFromUrl);
    if (!user) return "User not found";
    return tab ? `${user.name}: ${tab}` : user.name;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return "User"; // the page itself shows the problem
  }
}
