import "server-only";
import { cache } from "react";
import { type Answer, getAcceptedAnswerIds, getAnswers } from "./api/answers";
import { ApiError } from "./api/client";
import {
  type Comment,
  type Entity,
  getBookmarkCount,
  getComments,
  getVoteStats,
  type VoteStats,
} from "./api/interactions";
import { optional } from "./api/optional";
import { getQuestion, type Question } from "./api/questions";
import { type Author, getAuthors } from "./api/users";

export type CommentWithAuthor = Comment & { author?: Author };

/** What the other services add to a question or answer. */
export type PostDetails = {
  author?: Author;
  votes?: VoteStats;
  comments: CommentWithAuthor[];
};

export type AnswerWithDetails = Answer & PostDetails & { accepted: boolean };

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

export async function getQuestionDetails(question: Question) {
  const [{ details, missing }, bookmarks] = await Promise.all([
    getPostDetails("question", [question]),
    optional(getBookmarkCount(question.id)),
  ]);
  if (bookmarks === undefined) missing.push("bookmarks");
  return { details: details[0], bookmarks, missing };
}

/** Throws an ApiError when the answers themselves can't be loaded. */
export async function getAnswersWithDetails(questionId: number) {
  const answers = await getAnswers(questionId);
  if (answers.length === 0) return { answers: [], missing: [] };

  const [{ details, missing }, acceptedIds] = await Promise.all([
    getPostDetails("answer", answers),
    optional(getAcceptedAnswerIds(answers.map((answer) => answer.id))),
  ]);
  if (!acceptedIds) missing.push("the accepted answer");

  const result: AnswerWithDetails[] = answers.map((answer, index) => ({
    ...answer,
    ...details[index],
    accepted: acceptedIds?.includes(answer.id) ?? false,
  }));

  // Accepted first, then the best score. Equal scores stay newest first.
  result.sort(
    (a, b) => Number(b.accepted) - Number(a.accepted) || score(b) - score(a),
  );
  return { answers: result, missing };
}

/** One request per kind of detail, however many posts there are. */
async function getPostDetails(
  entity: Entity,
  posts: { id: number; author_id: number }[],
) {
  const ids = posts.map((post) => post.id);
  const [votes, { comments, authors }] = await Promise.all([
    optional(getVoteStats(entity, ids)),
    getCommentsAndAuthors(entity, ids, posts),
  ]);

  const findAuthor = (id: number) => authors?.find((user) => user.id === id);
  const details: PostDetails[] = posts.map((post) => ({
    author: findAuthor(post.author_id),
    votes: votes?.[post.id],
    comments: (comments ?? [])
      .filter((comment) => comment.entity_id === post.id)
      .map((comment) => ({ ...comment, author: findAuthor(comment.author_id) }))
      .reverse(), // oldest first, so they read like a conversation
  }));

  const missing: string[] = [];
  if (!votes) missing.push("votes");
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
