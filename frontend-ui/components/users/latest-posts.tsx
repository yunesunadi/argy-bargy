import Link from "next/link";
import { Message } from "@/components/message";
import { VoteCount } from "@/components/questions/vote-count";
import { Badge } from "@/components/ui/badge";
import { ApiError } from "@/lib/api/client";
import type { VoteStats } from "@/lib/api/interactions";
import { plural } from "@/lib/format";
import { getWrittenAnswers } from "@/lib/profile-lists";
import { tabUrl } from "@/lib/profile-tabs";
import { getAuthorList } from "@/lib/question-list";

type Post = {
  id: number;
  title: string;
  href?: string;
  votes?: VoteStats;
  badge?: string | false;
};
type Latest = { posts: Post[]; total: number };

export function LatestQuestions({ userId }: { userId: number }) {
  return (
    <LatestPosts
      word="question"
      href={tabUrl(userId, "questions")}
      load={async () => {
        const { items, total } = await getAuthorList(userId, 1);
        const posts = items.map(({ id, title, votes, answers }) => ({
          id,
          title,
          href: `/questions/${id}`,
          votes,
          badge: answers?.has_right_answer && "Answer accepted",
        }));
        return { posts, total };
      }}
    />
  );
}

export function LatestAnswers({ userId }: { userId: number }) {
  return (
    <LatestPosts
      word="answer"
      href={tabUrl(userId, "answers")}
      load={async () => {
        const { items, total } = await getWrittenAnswers(userId, 1);
        const posts = items.map(({ id, question, votes, accepted }) => ({
          id,
          title: question?.title ?? "Question not available",
          href: question && `/questions/${question.id}#answer-${id}`,
          votes,
          badge: accepted && "Accepted",
        }));
        return { posts, total };
      }}
    />
  );
}

/** The newest few posts as a short list, with a link to all of them. */
async function LatestPosts(props: {
  word: string;
  /** The tab with the whole list. */
  href: string;
  load: () => Promise<Latest>;
}) {
  const { word, href, load } = props;

  let latest: Latest;
  try {
    latest = await load();
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return (
      <Message tone="error" title={`The ${word}s can't be loaded right now.`}>
        Try again in a minute.
      </Message>
    );
  }

  const { posts, total } = latest;
  return (
    <section className="min-w-0 rounded-card bg-surface p-5">
      <h2 className="mb-3 text-[1.375rem] leading-tight font-semibold sm:text-[1.625rem]">
        {total === 0 ? `No ${word}s yet` : plural(total, word)}
      </h2>
      <ul>
        {posts.map((post) => (
          <li key={post.id} className="border-t border-soft py-3">
            {post.href ? (
              <Link
                href={post.href}
                className="font-semibold wrap-anywhere hover:underline"
              >
                {post.title}
              </Link>
            ) : (
              post.title
            )}
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
              {post.votes && <VoteCount votes={post.votes} />}
              {post.badge && <Badge>{post.badge}</Badge>}
            </div>
          </li>
        ))}
      </ul>
      {total > posts.length && (
        <div className="border-t border-soft pt-2">
          <Link
            href={href}
            className="inline-flex min-h-11 items-center font-semibold text-link hover:underline"
          >
            See all {plural(total, word)}
          </Link>
        </div>
      )}
    </section>
  );
}
