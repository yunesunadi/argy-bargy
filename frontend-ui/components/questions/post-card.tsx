import Link from "next/link";
import { DeleteButton } from "@/components/forms/delete-button";
import { PostBody } from "@/components/post-body";
import { Avatar } from "@/components/ui/avatar";
import { textButtonStyles } from "@/components/ui/button";
import { deleteComment } from "@/lib/actions/comments";
import type { Entity } from "@/lib/api/interactions";
import type { Author } from "@/lib/api/users";
import { formatDate, plural } from "@/lib/format";
import type {
  Bookmarks,
  CommentWithAuthor,
  PostDetails,
  PostVotes,
} from "@/lib/question-page";
import { authUrl } from "@/lib/return-to";
import { Bubble } from "./accepted";
import { BookmarkButton } from "./bookmark-button";
import { PostControls } from "./post-controls";
import { VoteButtons } from "./vote-buttons";

/** Who is looking at the page. `userId` is null when logged out. */
export type Viewer = { userId: number | null; questionId: number };

type Props = {
  label: string;
  entity: Entity;
  post: { id: number; author_id: number; body: string; created_at: string };
  /** Left out while the details are still loading. */
  details?: PostDetails;
  /** Left out while loading. Without it there are no buttons. */
  viewer?: Viewer;
  /** Only for questions. */
  bookmarks?: Bookmarks;
  /** Only for answers: whether the viewer asked the question. */
  canAccept?: boolean;
  /** Extra facts under the text, such as tags. */
  children?: React.ReactNode;
};

/** The speech bubble a question and an answer share. */
export function PostCard(props: Props) {
  const { label, entity, post, details, viewer, canAccept = false } = props;
  const content = <PostContent {...props} />;

  return (
    <article
      id={`${entity}-${post.id}`}
      tabIndex={-1} // lets the page move the focus to a new answer
      aria-label={label}
      className="flex items-end gap-3 rounded-card"
    >
      <Avatar name={details?.author?.name} className="hidden sm:flex" />
      <Bubble answerId={entity === "answer" ? post.id : undefined}>
        {!viewer && content}
        {viewer?.userId === null && (
          <>
            {content}
            <Link
              href={authUrl("/login", `/questions/${viewer.questionId}`)}
              className={`${textButtonStyles("link")} mt-2 -mb-2 min-h-11`}
            >
              Log in to vote or comment
            </Link>
          </>
        )}
        {viewer && viewer.userId !== null && (
          <PostControls
            entity={entity}
            post={{ id: post.id, body: post.body }}
            own={viewer.userId === post.author_id}
            canAccept={canAccept}
          >
            {content}
          </PostControls>
        )}
      </Bubble>
    </article>
  );
}

function PostContent(props: Props) {
  const { entity, post, details, viewer, bookmarks, children } = props;

  // Buttons when we know what this user chose before, otherwise only numbers.
  const votes = details?.votes && (
    <Votes entity={entity} post={post} votes={details.votes} />
  );
  const marks = bookmarks && (
    <BookmarkCount questionId={post.id} bookmarks={bookmarks} />
  );
  const loggedIn = viewer !== undefined && viewer.userId !== null;

  return (
    <>
      <PostBody markdown={post.body} />
      {loggedIn && (votes || marks) && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          {votes}
          {marks}
        </div>
      )}
      <div
        className={`flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-sm ${
          loggedIn ? "mt-3" : "mt-4"
        }`}
      >
        {!loggedIn && votes}
        {!loggedIn && marks}
        {children}
        <span className="text-muted sm:ml-auto">
          {entity === "question" ? "Asked" : "Answered"}{" "}
          {details && <>by <AuthorLink author={details.author} />, </>}
          <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
        </span>
      </div>
      {details && details.comments.length > 0 && (
        <Comments comments={details.comments} userId={viewer?.userId} />
      )}
    </>
  );
}

function Votes({
  entity,
  post,
  votes,
}: {
  entity: Entity;
  post: { id: number };
  votes: PostVotes;
}) {
  const { mine } = votes;
  if (mine !== undefined) {
    return <VoteButtons entity={entity} postId={post.id} votes={{ ...votes, mine }} />;
  }
  return (
    <span>
      <strong className="font-semibold">{votes.upvotes_count}</strong> for,{" "}
      <strong className="font-semibold">{votes.downvotes_count}</strong> against
    </span>
  );
}

function BookmarkCount({
  questionId,
  bookmarks,
}: {
  questionId: number;
  bookmarks: Bookmarks;
}) {
  const { count, mine } = bookmarks;
  if (mine !== undefined) {
    return <BookmarkButton questionId={questionId} bookmarks={{ count, mine }} />;
  }
  return (
    <span>
      <strong className="font-semibold">{count}</strong>{" "}
      {count === 1 ? "bookmark" : "bookmarks"}
    </span>
  );
}

function Comments({
  comments,
  userId,
}: {
  comments: CommentWithAuthor[];
  userId?: number | null;
}) {
  return (
    <>
      <h3 className="mt-5 mb-2 font-sans text-sm font-semibold text-muted">
        {plural(comments.length, "comment")}
      </h3>
      <ul className="text-[0.9375rem]">
        {comments.map((comment) => (
          <li key={comment.id} className="border-t border-soft py-2.5 wrap-anywhere">
            {/* Plain text: React escapes it, so any HTML shows as typed. */}
            <span className="whitespace-pre-line">{comment.body.trim()}</span>{" "}
            <span className="text-muted">
              <AuthorLink author={comment.author} />,{" "}
              <time dateTime={comment.created_at}>
                {formatDate(comment.created_at)}
              </time>
            </span>
            {comment.author_id === userId && (
              <span className="ml-3">
                {/* bind fills in the ID, so the button only has to call it. */}
                <DeleteButton
                  short
                  thing="comment"
                  warning="It disappears for everyone."
                  action={deleteComment.bind(null, comment.id)}
                />
              </span>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function AuthorLink({ author }: { author?: Author }) {
  if (!author) return "unknown author";
  return (
    <Link
      href={`/users/${author.id}`}
      className="font-semibold text-ink hover:underline"
    >
      {author.name}
    </Link>
  );
}
