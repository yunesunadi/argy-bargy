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
  getQuestionsByAuthor,
  getQuestionsByIds,
  getTaggedCount,
  getTaggedQuestions,
  type Question,
} from "./api/questions";
import { type Author, getAuthors } from "./api/users";
import { type ListPage, pageRange, slicePage } from "./list-url";

export const PAGE_SIZE = 5;

export type QuestionView = "all" | "unanswered";

/** A question with details from the other services. Missing ones are undefined. */
export type QuestionSummary = Question & {
  answers?: AnswerStats;
  votes?: VoteStats;
  author?: Author;
};

export type QuestionPage = ListPage<QuestionSummary>;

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

/** The questions one user asked. */
export async function getAuthorList(
  authorId: number,
  page: number,
): Promise<QuestionPage> {
  const questions = await getQuestionsByAuthor(authorId);
  const shown = slicePage(questions, page, PAGE_SIZE);
  return { total: questions.length, ...(await addDetails(shown)) };
}

/** The questions with these IDs, in the order of the IDs. */
export async function getPickedList(
  ids: number[],
  page: number,
): Promise<QuestionPage> {
  const shownIds = slicePage(ids, page, PAGE_SIZE);
  const found = shownIds.length > 0 ? await getQuestionsByIds(shownIds) : [];
  const questions = shownIds.flatMap(
    (id) => found.find((question) => question.id === id) ?? [],
  );
  return { total: ids.length, ...(await addDetails(questions)) };
}

/** Adds what the other services know about these questions. */
async function addDetails(questions: Question[]) {
  if (questions.length === 0) return { items: [], missing: [] };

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

  return { items: summaries, missing };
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
  return {
    questions: slicePage(unanswered, page, PAGE_SIZE),
    total: unanswered.length,
  };
}
