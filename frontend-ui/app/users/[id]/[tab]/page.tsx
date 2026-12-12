import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TabResults } from "@/components/users/tab-results";
import { optional } from "@/lib/api/optional";
import { findUser, profileTitle } from "@/lib/find-user";
import { readListParams } from "@/lib/list-url";
import { isTabSlug, tabTitle } from "@/lib/profile-tabs";

type Props = PageProps<"/users/[id]/[tab]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, tab } = await params;
  if (!isTabSlug(tab)) return { title: "Page not found" };
  return { title: await profileTitle(id, tabTitle(tab)) };
}

/** One file for all ten tabs: /users/4/answers, /users/4/bookmarks, … */
export default function Page({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<TabSkeleton />}>
      {params.then(({ id, tab }) => (
        <Tab id={id} tab={tab} searchParams={searchParams} />
      ))}
    </Suspense>
  );
}

async function Tab(props: {
  id: string;
  tab: string;
  searchParams: Props["searchParams"];
}) {
  if (!isTabSlug(props.tab)) notFound();

  const user = await optional(findUser(props.id));
  if (user === null) notFound();
  if (!user) return null; // user-service failed, which the layout explains

  const { page } = readListParams(await props.searchParams);
  return <TabResults slug={props.tab} userId={user.id} page={page} />;
}

function TabSkeleton() {
  return (
    <div role="status">
      <p className="mt-8 mb-3 font-medium text-muted">Loading…</p>
      <div aria-hidden className="flex flex-col gap-3 motion-safe:animate-pulse">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="h-32 rounded-card rounded-bl-sm bg-surface"
          />
        ))}
      </div>
    </div>
  );
}
