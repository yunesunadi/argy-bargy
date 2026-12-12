import { formatDate } from "@/lib/format";
import type { CommentSummary } from "@/lib/profile-lists";
import { PostTitle } from "./post-title";

export function CommentCard({ comment }: { comment: CommentSummary }) {
  return (
    <article className="rounded-card rounded-bl-sm bg-surface px-5 py-4">
      <PostTitle question={comment.question} answerId={comment.answerId} />
      {/* Plain text: React escapes it, so any HTML shows as typed. */}
      <p className="my-2.5 rounded-2xl rounded-bl-sm bg-ground px-4 py-2.5 wrap-anywhere whitespace-pre-line">
        {comment.body.trim()}
      </p>
      <p className="text-sm text-muted">
        Commented{" "}
        <time dateTime={comment.created_at}>{formatDate(comment.created_at)}</time>
      </p>
    </article>
  );
}
