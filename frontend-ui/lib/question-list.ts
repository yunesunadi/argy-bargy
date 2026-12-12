import "server-only";
import {
  type AnswerStats,
  getAnsweredQuestionIds,
  getAnswerStats,
} from "./api/answers";
import { getVoteStats, type VoteStats } from "./api/interactions";
import { optional } from "./api/optional";
import {
  getQuestionCount,
  getQuestions,
  getTaggedCount,
  getTaggedQuestions,
  type Question,
} from "./api/questions";
import { type Author, getAuthors } from "./api/users";
import { pageRange } from "./list-url";

export const PAGE_SIZE = 5;

export type QuestionView = "all" | "unanswered";

/** A question with details from the other services. Missing ones are undefined. */
export type QuestionSummary = Question & {
  answers?: AnswerStats;
  votes?: VoteStats;
  author?: Author;
};

/** One page of a list, and how many questions the whole list has. */
export type QuestionPage = {
  questions: QuestionSummary[];
  total: number;
  /** What couldn't be loaded. */
  missing: string[];
};

/** Throws an ApiError when the questions themselves can't be loaded. */
export async function getQuestionList(
  view: QuestionView,
  search: string,
  page: number,
): Promise<QuestionPage> {
  const { questions, total } =
    view === "all"
      ? await findAll(search, page)
      : await findUnanswered(search, page);
  return { total, ...(await addDetails(questions)) };
}

export async function getTaggedList(
  tagId: number,
  page: number,
): Promise<QuestionPage> {
  const [questions, total] = await Promise.all([
    getTaggedQuestions(tagId, pageRange(page, PAGE_SIZE)),
    getTaggedCount(tagId),
  ]);
  return { total, ...(await addDetails(questions)) };
}

/** Adds what the other services know about these questions. */
async function addDetails(questions: Question[]) {
  if (questions.length === 0) return { questions, missing: [] };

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

  return { questions: summaries, missing };
}

async function findAll(search: string, page: number) {
  const [questions, total] = await Promise.all([
    getQuestions({ search, ...pageRange(page, PAGE_SIZE) }),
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
