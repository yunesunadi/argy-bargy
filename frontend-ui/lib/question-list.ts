import "server-only";
import {
  type AnswerStats,
  getAnsweredQuestionIds,
  getAnswerStats,
} from "./api/answers";
import { ApiError } from "./api/client";
import { getVoteStats, type VoteStats } from "./api/interactions";
import {
  getQuestionCount,
  getQuestions,
  type Question,
} from "./api/questions";
import { type Author, getAuthors } from "./api/users";

export const PAGE_SIZE = 5;

export type QuestionView = "all" | "unanswered";

/** A question with details from the other services. Missing ones are undefined. */
export type QuestionSummary = Question & {
  answers?: AnswerStats;
  votes?: VoteStats;
  author?: Author;
};

export async function getQuestionList(
  view: QuestionView,
  search: string,
  page: number,
) {
  // Without these the page has nothing to show, so errors are left to the caller.
  const { questions, total } =
    view === "all"
      ? await findAll(search, page)
      : await findUnanswered(search, page);

  if (questions.length === 0) return { questions, total, missing: [] };

  const ids = questions.map((question) => question.id);
  const authorIds = [...new Set(questions.map((q) => q.author_id))];

  // All three run at the same time, and any of them may fail.
  const [answers, votes, authors] = await Promise.all([
    optional(getAnswerStats(ids)),
    optional(getVoteStats("question", ids)),
    optional(getAuthors(authorIds)),
  ]);

  const summaries: QuestionSummary[] = questions.map((question) => ({
    ...question,
    answers: answers?.[question.id],
    votes: votes?.[question.id],
    author: authors?.find((author) => author.id === question.author_id),
  }));

  const missing = [
    !answers && "answer counts",
    !votes && "votes",
    !authors && "author names",
  ].filter((name) => name !== false);

  return { questions: summaries, total, missing };
}

async function findAll(search: string, page: number) {
  const [questions, total] = await Promise.all([
    getQuestions({ search, limit: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE }),
    getQuestionCount(search),
  ]);
  return { questions, total };
}

async function findUnanswered(search: string, page: number) {
  // Questions and answers live in different services, so neither one can
  // answer this alone. We fetch both and compare them here.
  const [questions, answeredIds] = await Promise.all([
    getQuestions({ search }),
    getAnsweredQuestionIds(),
  ]);
  const answered = new Set(answeredIds);
  const unanswered = questions.filter((question) => !answered.has(question.id));
  const start = (page - 1) * PAGE_SIZE;
  return {
    questions: unanswered.slice(start, start + PAGE_SIZE),
    total: unanswered.length,
  };
}

/** Turns a failed backend call into undefined so the rest can still be shown. */
async function optional<T>(call: Promise<T>): Promise<T | undefined> {
  try {
    return await call;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return undefined;
  }
}
