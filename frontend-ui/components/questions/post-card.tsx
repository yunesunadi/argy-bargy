import Link from "next/link";
import { PostBody } from "@/components/post-body";
import { Avatar } from "@/components/ui/avatar";
import type { Author } from "@/lib/api/users";
import { formatDate, plural } from "@/lib/format";
import type { CommentWithAuthor, PostDetails } from "@/lib/question-page";

type Props = {
  label: string;
  verb: "Asked" | "Answered";
  post: { body: string; created_at: string };
  /** Left out while the details are still loading. */
  details?: PostDetails;
  accepted?: boolean;
  /** Extra facts next to the votes, such as bookmarks and tags. */
  children?: React.ReactNode;
};

/** The speech bubble a question and an answer share. */
export function PostCard(props: Props) {
  const { label, verb, post, details, accepted = false, children } = props;

  return (
    <article aria-label={label} className="flex items-end gap-3">
      <Avatar name={details?.author?.name} className="hidden sm:flex" />
      <div
        className={`min-w-0 flex-1 rounded-card rounded-bl-sm bg-surface p-4 sm:px-6 sm:py-5 ${
          accepted ? "border-2 border-(--solid)" : ""
        }`}
      >
        {accepted && (
          <p className="mb-3 w-fit rounded-full bg-solid px-3 py-1 text-sm font-semibold text-on-solid">
            Accepted answer
          </p>
        )}
        <PostBody markdown={post.body} />
        <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-sm">
          {details?.votes && (
            <span>
              <strong className="font-semibold">
                {details.votes.upvotes_count}
              </strong>{" "}
              for,{" "}
              <strong className="font-semibold">
                {details.votes.downvotes_count}
              </strong>{" "}
              against
            </span>
          )}
          {children}
          <span className="text-muted sm:ml-auto">
            {verb} {details && <>by <AuthorLink author={details.author} />, </>}
            <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
          </span>
        </div>
        {details && details.comments.length > 0 && (
          <Comments comments={details.comments} />
        )}
      </div>
    </article>
  );
}

function Comments({ comments }: { comments: CommentWithAuthor[] }) {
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
