import "server-only";
import { cache } from "react";
import { type Answer, getAcceptances, getAnswers } from "./api/answers";
import { ApiError } from "./api/client";
import {
  type Comment,
  type Entity,
  getBookmarkCount,
  getComments,
  getUserBookmark,
  getUserVotes,
  getVoteStats,
  type VoteStats,
  type VoteType,
} from "./api/interactions";
import { optional } from "./api/optional";
import { getQuestion, type Question } from "./api/questions";
import { type Author, getAuthors } from "./api/users";

export type CommentWithAuthor = Comment & { author?: Author };

/**
 * `mine` is null when the user hasn't voted. It is left out when nobody is
 * logged in or we couldn't find out; then the page shows no vote buttons.
 */
export type PostVotes = VoteStats & { mine?: VoteType | null };
export type Bookmarks = { count: number; mine?: boolean };

/** What the other services add to a question or answer. */
export type PostDetails = {
  author?: Author;
  votes?: PostVotes;
  comments: CommentWithAuthor[];
};

export type AnswerWithDetails = Answer & PostDetails;

/**
 * The question, or null when it doesn't exist. cache() lets the page title and
 * the page itself share one request.
 */
export const findQuestion = cache(
  async (idFromUrl: string): Promise<Question | null> => {
    // Anyone can type anything in the URL. 2147483647 is PostgreSQL's limit.
    const id = Number(idFromUrl);
    if (!/^\d+$/.test(idFromUrl) || id > 2_147_483_647) return null;

    try {
      return await getQuestion(id);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },
);

/** `userId` is null when nobody is logged in. */
export async function getQuestionDetails(
  question: Question,
  userId: number | null,
) {
  const [{ details, missing }, count, bookmark] = await Promise.all([
    getPostDetails("question", [question], userId),
    optional(getBookmarkCount(question.id)),
    userId === null ? null : optional(getUserBookmark(question.id, userId)),
  ]);
  let bookmarks: Bookmarks | undefined;
  if (count === undefined) missing.push("bookmarks");
  else {
    const known = userId !== null && bookmark !== undefined;
    bookmarks = { count, mine: known ? bookmark !== null : undefined };
    if (bookmark === undefined) missing.push("your bookmark");
  }
  return { details: details[0], bookmarks, missing };
}

/** Throws an ApiError when the answers themselves can't be loaded. */
export async function getAnswersWithDetails(
  questionId: number,
  userId: number | null,
) {
  const answers = await getAnswers(questionId);
  if (answers.length === 0) return { answers: [], missing: [] };

  const [{ details, missing }, acceptances] = await Promise.all([
    getPostDetails("answer", answers, userId),
    optional(getAcceptances(answers.map((answer) => answer.id))),
  ]);
  if (!acceptances) missing.push("the accepted answer");
  // Null means no accepted answer, undefined that we couldn't find out.
  const acceptedId = acceptances && (acceptances[0]?.answer_id ?? null);

  const result: AnswerWithDetails[] = answers.map((answer, index) => ({
    ...answer,
    ...details[index],
  }));

  // Accepted first, then the best score. Equal scores stay newest first.
  result.sort(
    (a, b) =>
      Number(b.id === acceptedId) - Number(a.id === acceptedId) ||
      score(b) - score(a),
  );
  return { answers: result, acceptedId, missing };
}

/** One request per kind of detail, however many posts there are. */
async function getPostDetails(
  entity: Entity,
  posts: { id: number; author_id: number }[],
  userId: number | null,
) {
  const ids = posts.map((post) => post.id);
  const [votes, userVotes, { comments, authors }] = await Promise.all([
    optional(getVoteStats(entity, ids)),
    userId === null ? null : optional(getUserVotes(entity, ids, userId)),
    getCommentsAndAuthors(entity, ids, posts),
  ]);

  const findAuthor = (id: number) => authors?.find((user) => user.id === id);
  const details: PostDetails[] = posts.map((post) => ({
    author: findAuthor(post.author_id),
    votes: votes?.[post.id] && {
      ...votes[post.id],
      mine:
        // Null and undefined both mean that we don't know.
        userVotes
          ? (userVotes.find((vote) => vote.entity_id === post.id)?.type ?? null)
          : undefined,
    },
    comments: (comments ?? [])
      .filter((comment) => comment.entity_id === post.id)
      .map((comment) => ({ ...comment, author: findAuthor(comment.author_id) }))
      .reverse(), // oldest first, so they read like a conversation
  }));

  const missing: string[] = [];
  if (!votes) missing.push("votes");
  else if (userVotes === undefined) missing.push("your votes");
  if (!comments) missing.push("comments");
  if (!authors) missing.push("author names");
  return { details, missing };
}

async function getCommentsAndAuthors(
  entity: Entity,
  ids: number[],
  posts: { author_id: number }[],
) {
  // Comments come first because they tell us which extra names we need.
  const comments = await optional(getComments(entity, ids));
  const authorIds = [...posts, ...(comments ?? [])].map((row) => row.author_id);
  const authors = await optional(getAuthors([...new Set(authorIds)]));
  return { comments, authors };
}

function score({ votes }: PostDetails) {
  return votes ? votes.upvotes_count - votes.downvotes_count : 0;
}
