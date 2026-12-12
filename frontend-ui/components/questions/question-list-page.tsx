import Link from "next/link";
import { Suspense } from "react";
import { EmptyList } from "@/components/lists/empty-list";
import { SearchForm } from "@/components/lists/search-form";
import { buttonStyles } from "@/components/ui/button";
import { listUrl, readListParams, type SearchParams } from "@/lib/list-url";
import { getQuestionList, type QuestionView } from "@/lib/question-list";
import { QuestionResults, QuestionResultsSkeleton } from "./question-results";

type Props = { view: QuestionView; searchParams: SearchParams };

const paths = { all: "/questions", unanswered: "/questions/unanswered" };

/** The shared page behind the All and Unanswered tabs. */
export function QuestionListPage({ view, searchParams }: Props) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-5xl leading-none font-extrabold tracking-tight">
          Questions
        </h1>
        <Link href="/questions/ask" className={buttonStyles("accent")}>
          Ask a question
        </Link>
      </div>

      {/* The URL is only known once a visitor arrives, so everything that
          reads searchParams waits inside Suspense. */}
      <Suspense fallback={<Toolbar view={view} search="" />}>
        <ToolbarFromUrl view={view} searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<QuestionResultsSkeleton />}>
        <Results view={view} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ToolbarFromUrl({ view, searchParams }: Props) {
  const { search } = readListParams(await searchParams);
  return <Toolbar view={view} search={search} />;
}

function Toolbar({ view, search }: { view: QuestionView; search: string }) {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <SearchForm
        action={paths[view]}
        value={search}
        label="Search questions by title"
        placeholder="Search by title"
      />
      <nav aria-label="Question filters" className="flex gap-2">
        <Tab label="All" view="all" current={view} search={search} />
        <Tab label="Unanswered" view="unanswered" current={view} search={search} />
      </nav>
    </div>
  );
}

function Tab(props: {
  label: string;
  view: QuestionView;
  current: QuestionView;
  search: string;
}) {
  const active = props.view === props.current;
  return (
    <Link
      href={listUrl(paths[props.view], props.search)}
      aria-current={active ? "page" : undefined}
      className={`flex h-12 items-center rounded-full border-2 px-5 font-semibold ${
        active
          ? "border-(--solid) bg-solid text-on-solid"
          : "border-border bg-surface"
      }`}
    >
      {props.label}
    </Link>
  );
}

async function Results({ view, searchParams }: Props) {
  const { search, page } = readListParams(await searchParams);
  return (
    <QuestionResults
      load={() => getQuestionList(view, search, page)}
      page={page}
      hrefFor={(target) => listUrl(paths[view], search, target)}
      empty={<NoQuestions view={view} search={search} />}
    />
  );
}

function NoQuestions({ view, search }: { view: QuestionView; search: string }) {
  if (search) {
    return (
      <EmptyList
        title="Nobody has raised that yet"
        hint="Try fewer words, or ask it yourself."
      />
    );
  }
  if (view === "unanswered") {
    return (
      <EmptyList
        title="Every question has an answer"
        hint="Switch to All to read them."
      />
    );
  }
  return <EmptyList title="No questions yet" hint="Be the first to ask one." />;
}
