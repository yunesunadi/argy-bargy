import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyList } from "@/components/lists/empty-list";
import { Message } from "@/components/message";
import {
  QuestionResults,
  QuestionResultsSkeleton,
} from "@/components/questions/question-results";
import { buttonStyles } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import type { TagWithOwner } from "@/lib/api/tags";
import { findTag } from "@/lib/find-tag";
import { listUrl, readListParams } from "@/lib/list-url";
import { getTaggedList } from "@/lib/question-list";
import { getSession } from "@/lib/session";

type Props = PageProps<"/tags/[id]">;
type SearchParams = Props["searchParams"];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const tag = await findTag(id);
    return { title: tag?.name ?? "Tag not found" };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { title: "Tag" }; // the page itself shows the problem
  }
}

export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<TagSkeleton />}>
      {params.then(({ id }) => (
        <TagContent id={id} searchParams={searchParams} />
      ))}
    </Suspense>
  );
}

async function TagContent(props: { id: string; searchParams: SearchParams }) {
  let tag: TagWithOwner | null;
  try {
    tag = await findTag(props.id);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return (
      <Message tone="error" title="This tag can't be loaded right now.">
        Try again in a minute.
      </Message>
    );
  }
  if (!tag) notFound();

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[2.5rem] leading-none font-extrabold tracking-tight wrap-anywhere sm:text-5xl">
          {tag.name}
        </h1>
        <div className="flex flex-wrap gap-2">
          <Suspense>
            <EditLink tag={tag} />
          </Suspense>
          <Link href="/questions/ask" className={buttonStyles("accent")}>
            Ask a question
          </Link>
        </div>
      </div>
      <p className="mt-3 max-w-[62ch] wrap-anywhere whitespace-pre-line">
        {tag.description}
      </p>
      <Suspense fallback={<QuestionResultsSkeleton />}>
        <TaggedQuestions tagId={tag.id} searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

/** Only for the tag's creator. The backend checks this again when saving. */
async function EditLink({ tag }: { tag: TagWithOwner }) {
  const session = await getSession();
  if (session?.userId !== tag.user_id) return null;
  return (
    <Link href={`/tags/${tag.id}/edit`} className={buttonStyles("outline")}>
      Edit description
    </Link>
  );
}

async function TaggedQuestions(props: {
  tagId: number;
  searchParams: SearchParams;
}) {
  const { tagId } = props;
  const { page } = readListParams(await props.searchParams);
  return (
    <QuestionResults
      load={() => getTaggedList(tagId, page)}
      page={page}
      hrefFor={(target) => listUrl(`/tags/${tagId}`, "", target)}
      empty={
        <EmptyList
          title="No questions with this tag yet"
          hint="Be the first to ask one."
        />
      }
      countAsHeading
    />
  );
}

function TagSkeleton() {
  return (
    <div role="status">
      <p className="mb-5 font-medium text-muted">Loading tag…</p>
      <div
        aria-hidden
        className="h-24 rounded-card bg-surface motion-safe:animate-pulse"
      />
    </div>
  );
}
