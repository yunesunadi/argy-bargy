import "server-only";
import { ApiError } from "./client";

/** Turns a failed backend call into undefined so the rest can still be shown. */
export async function optional<T>(call: Promise<T>): Promise<T | undefined> {
  try {
    return await call;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return undefined;
  }
}
