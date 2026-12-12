import "server-only";
import { getAnswerCounts } from "./api/answers";
import { optional } from "./api/optional";
import { getQuestionCounts } from "./api/questions";
import { getUserCount, getUsers, type User } from "./api/users";
import { type ListPage, pageRange } from "./list-url";

export const USERS_PER_PAGE = 12;

/** A user with counts from the other services. Missing ones are undefined. */
export type UserSummary = User & { questions?: number; answers?: number };

/** Throws an ApiError when the users themselves can't be loaded. */
export async function getUserList(
  search: string,
  page: number,
): Promise<ListPage<UserSummary>> {
  const [users, total] = await Promise.all([
    getUsers({ search, ...pageRange(page, USERS_PER_PAGE) }),
    getUserCount(search),
  ]);
  if (users.length === 0) return { items: [], total, missing: [] };

  const ids = users.map((user) => user.id);
  const [questions, answers] = await Promise.all([
    optional(getQuestionCounts(ids)),
    optional(getAnswerCounts(ids)),
  ]);

  const missing: string[] = [];
  if (!questions) missing.push("question counts");
  if (!answers) missing.push("answer counts");
  return {
    items: users.map((user) => ({
      ...user,
      questions: questions?.[user.id],
      answers: answers?.[user.id],
    })),
    total,
    missing,
  };
}
