import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyList, EmptyPage } from "@/components/lists/empty-list";
import { Pagination } from "@/components/lists/pagination";
import { SearchForm } from "@/components/lists/search-form";
import { Message } from "@/components/message";
import { TagCard } from "@/components/tags/tag-card";
import { buttonStyles } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { getTagCount, getTags, type Tag } from "@/lib/api/tags";
import { plural } from "@/lib/format";
import { listUrl, pageRange, readListParams } from "@/lib/list-url";

export const metadata: Metadata = { title: "Tags" };

const PAGE_SIZE = 12;
const gridStyles = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3";

type Props = PageProps<"/tags">;

export default function Page({ searchParams }: Props) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-5xl leading-none font-extrabold tracking-tight">
          Tags
        </h1>
        <Link href="/tags/new" className={buttonStyles("accent")}>
          Create a tag
        </Link>
      </div>
      <p className="mt-3 max-w-[62ch]">
        Tags group questions about the same subject. The right ones help your
        question reach people who can answer it.
      </p>

      <Suspense fallback={<TagSearch value="" />}>
        {searchParams.then((params) => (
          <TagSearch value={readListParams(params).search} />
        ))}
      </Suspense>
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function TagSearch({ value }: { value: string }) {
  return (
    <div className="mt-5 flex">
      <SearchForm
        action="/tags"
        value={value}
        label="Search tags by name"
        placeholder="Search by name"
      />
    </div>
  );
}

async function Results({ searchParams }: Pick<Props, "searchParams">) {
  const { search, page } = readListParams(await searchParams);

  let tags: Tag[];
  let total: number;
  try {
    [tags, total] = await Promise.all([
      getTags({ search, ...pageRange(page, PAGE_SIZE) }),
      getTagCount(search),
    ]);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return (
      <div className="mt-5">
        <Message tone="error" title="Tags can't be loaded right now.">
          Try again in a minute.
        </Message>
      </div>
    );
  }

  return (
    <>
      <p role="status" className="mt-4 mb-3 font-medium text-muted">
        {plural(total, "tag")}
      </p>

      {tags.length > 0 ? (
        <ul className={gridStyles}>
          {tags.map((tag) => (
            <TagCard key={tag.id} tag={tag} />
          ))}
        </ul>
      ) : total > 0 ? (
        <EmptyPage />
      ) : search ? (
        <EmptyList
          title="No tag has that name"
          hint="Try a shorter word, or create the tag yourself."
        />
      ) : (
        <EmptyList title="No tags yet" hint="Be the first to create one." />
      )}

      <Pagination
        current={page}
        last={Math.ceil(total / PAGE_SIZE)}
        hrefFor={(target) => listUrl("/tags", search, target)}
      />
    </>
  );
}

function ResultsSkeleton() {
  return (
    <div role="status">
      <p className="mt-4 mb-3 font-medium text-muted">Loading tags…</p>
      <div aria-hidden className={`${gridStyles} motion-safe:animate-pulse`}>
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-30 rounded-card bg-surface" />
        ))}
      </div>
    </div>
  );
}
