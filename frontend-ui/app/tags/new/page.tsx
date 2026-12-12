import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { TagForm, TagFormSkeleton } from "@/components/tags/tag-form";
import { loginRequiredUrl } from "@/lib/return-to";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Create a tag" };

export default function Page() {
  return (
    <div className="mx-auto max-w-[760px]">
      <h1 className="mb-5 text-[2.5rem] leading-none font-extrabold tracking-tight sm:text-5xl">
        Create a tag
      </h1>
      <Suspense fallback={<TagFormSkeleton />}>
        <NewTag />
      </Suspense>
    </div>
  );
}

async function NewTag() {
  const session = await getSession();
  if (!session) redirect(loginRequiredUrl("/tags/new"));
  // The key keeps one user's draft away from the next user.
  return <TagForm key={session.userId} />;
}
