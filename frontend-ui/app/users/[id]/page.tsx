import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  LatestAnswers,
  LatestQuestions,
} from "@/components/users/latest-posts";
import { optional } from "@/lib/api/optional";
import { findUser, profileTitle } from "@/lib/find-user";

type Props = PageProps<"/users/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: await profileTitle((await params).id) };
}

/** The Summary tab. */
export default function Page({ params }: Props) {
  return (
    <div className="mt-3.5 grid items-start gap-3 md:grid-cols-2">
      <Suspense fallback={<SummarySkeleton />}>
        {params.then(({ id }) => (
          <Summary id={id} />
        ))}
      </Suspense>
    </div>
  );
}

async function Summary({ id }: { id: string }) {
  const user = await optional(findUser(id));
  if (user === null) notFound();
  if (!user) return null; // user-service failed, which the layout explains

  // Separate boundaries, so a slow service holds up only its own list.
  return (
    <>
      <Suspense fallback={<LatestSkeleton />}>
        <LatestQuestions userId={user.id} />
      </Suspense>
      <Suspense fallback={<LatestSkeleton />}>
        <LatestAnswers userId={user.id} />
      </Suspense>
    </>
  );
}

function SummarySkeleton() {
  return (
    <>
      <LatestSkeleton />
      <LatestSkeleton />
    </>
  );
}

function LatestSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="h-72 rounded-card bg-surface motion-safe:animate-pulse"
    />
  );
}
