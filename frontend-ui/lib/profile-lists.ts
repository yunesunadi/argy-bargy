import "server-only";
import {
  type Answer,
  getAcceptances,
  getAcceptancesByUser,
  getAnswersByAuthor,
  getAnswersByIds,
} from "./api/answers";
import {
  type Comment,
  type Entity,
  getBookmarksByUser,
  getCommentsByUser,
  getVotesByUser,
  getVoteStats,
  type VoteStats,
  type VoteType,
} from "./api/interactions";
import { optional } from "./api/optional";
import { getQuestionsByIds } from "./api/questions";
import { type Author, getAuthors } from "./api/users";
import { type ListPage, slicePage } from "./list-url";
import { getPickedList, PAGE_SIZE } from "./question-list";

type QuestionTitle = { id: number; title: string };

/** An answer with details from the other services. Missing ones are undefined. */
export type AnswerSummary = Answer & {
  question?: QuestionTitle;
  accepted?: boolean;
  votes?: VoteStats;
  author?: Author;
};

/** A comment with the question it belongs to, directly or through an answer. */
export type CommentSummary = Comment & {
  question?: QuestionTitle;
  /** Only for a comment on an answer. */
  answerId?: number;
};

// Votes, bookmarks and acceptances only hold IDs. So each list takes two steps:
// ask one service which IDs belong to the user, then load one page of them.

export async function getVotedQuestions(
  userId: number,
  type: VoteType,
  page: number,
) {
  return getPickedList(await getVotedIds("question", userId, type), page);
}

export async function getBookmarkedQuestions(userId: number, page: number) {
  const bookmarks = newestFirst(await getBookmarksByUser(userId));
  return getPickedList(bookmarks.map((row) => row.question_id), page);
}

export async function getWrittenAnswers(
  userId: number,
  page: number,
): Promise<ListPage<AnswerSummary>> {
  const answers = await getAnswersByAuthor(userId);
  const shown = slicePage(answers, page, PAGE_SIZE);
  return { total: answers.length, ...(await addDetails(shown)) };
}

export async function getVotedAnswers(
  userId: number,
  type: VoteType,
  page: number,
) {
  return getPickedAnswers(await getVotedIds("answer", userId, type), page);
}

export async function getAcceptedAnswers(userId: number, page: number) {
  const acceptances = newestFirst(await getAcceptancesByUser(userId));
  return getPickedAnswers(acceptances.map((row) => row.answer_id), page);
}

export async function getWrittenComments(
  userId: number,
  entity: Entity,
  page: number,
): Promise<ListPage<CommentSummary>> {
  const comments = newestFirst(await getCommentsByUser(entity, userId));
  const shown = slicePage(comments, page, PAGE_SIZE);
  const postIds = unique(shown.map((comment) => comment.entity_id));

  // A comment on an answer only knows the answer, which knows the question.
  const answers =
    entity === "answer" && postIds.length > 0
      ? await optional(getAnswersByIds(postIds))
      : [];
  const questionIdOf = (comment: Comment) =>
    entity === "question"
      ? comment.entity_id
      : answers?.find((answer) => answer.id === comment.entity_id)?.question_id;
  const questions = await findTitles(
    shown.flatMap((comment) => questionIdOf(comment) ?? []),
  );

  return {
    items: shown.map((comment) => ({
      ...comment,
      question: questions?.find((row) => row.id === questionIdOf(comment)),
      answerId: entity === "answer" ? comment.entity_id : undefined,
    })),
    total: comments.length,
    missing: answers && questions ? [] : ["question titles"],
  };
}

async function getVotedIds(entity: Entity, userId: number, type: VoteType) {
  const votes = await getVotesByUser(entity, userId);
  return newestFirst(votes.filter((vote) => vote.type === type)).map(
    (vote) => vote.entity_id,
  );
}

/** The answers with these IDs, in the order of the IDs. */
async function getPickedAnswers(
  ids: number[],
  page: number,
): Promise<ListPage<AnswerSummary>> {
  const shownIds = slicePage(ids, page, PAGE_SIZE);
  const found = shownIds.length > 0 ? await getAnswersByIds(shownIds) : [];
  const answers = shownIds.flatMap(
    (id) => found.find((answer) => answer.id === id) ?? [],
  );
  return { total: ids.length, ...(await addDetails(answers)) };
}

async function addDetails(answers: Answer[]) {
  if (answers.length === 0) return { items: [], missing: [] };

  const ids = answers.map((answer) => answer.id);
  const [questions, acceptances, votes, authors] = await Promise.all([
    findTitles(answers.map((answer) => answer.question_id)),
    optional(getAcceptances(ids)),
    optional(getVoteStats("answer", ids)),
    optional(getAuthors(unique(answers.map((answer) => answer.author_id)))),
  ]);

  const items: AnswerSummary[] = answers.map((answer) => ({
    ...answer,
    question: questions?.find((row) => row.id === answer.question_id),
    accepted: acceptances?.some((row) => row.answer_id === answer.id),
    votes: votes?.[answer.id],
    author: authors?.find((author) => author.id === answer.author_id),
  }));

  const missing: string[] = [];
  if (!questions) missing.push("question titles");
  if (!acceptances) missing.push("accepted answers");
  if (!votes) missing.push("votes");
  if (!authors) missing.push("author names");
  return { items, missing };
}

/** Undefined when question-service can't tell us. */
async function findTitles(ids: number[]): Promise<QuestionTitle[] | undefined> {
  return ids.length > 0 ? optional(getQuestionsByIds(unique(ids))) : [];
}

function unique(ids: number[]) {
  return [...new Set(ids)];
}

function newestFirst<Row extends { created_at: string }>(rows: Row[]) {
  return rows.toSorted((a, b) => b.created_at.localeCompare(a.created_at));
}
