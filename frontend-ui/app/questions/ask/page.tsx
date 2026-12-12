import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AskForm } from "@/components/questions/ask-form";
import { loginRequiredUrl } from "@/lib/return-to";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Ask a question" };

export default function Page() {
  return (
    <div className="mx-auto max-w-[760px]">
      <h1 className="mb-5 text-[2.5rem] leading-none font-extrabold tracking-tight sm:text-5xl">
        Ask a question
      </h1>
      <Suspense fallback={<FormSkeleton />}>
        <AskContent />
      </Suspense>
    </div>
  );
}

async function AskContent() {
  const session = await getSession();
  if (!session) redirect(loginRequiredUrl("/questions/ask"));

  // Next.js keeps a half-written form when you leave the page and come back.
  // The key gives each user their own, so nobody sees someone else's draft.
  return <AskForm key={session.userId} />;
}

function FormSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading…</span>
      <div
        aria-hidden
        className="h-[620px] rounded-card rounded-bl-sm bg-surface motion-safe:animate-pulse"
      />
    </div>
  );
}
