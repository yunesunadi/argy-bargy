import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { plural } from "@/lib/format";
import type { UserSummary } from "@/lib/user-list";

export function UserCard({ user }: { user: UserSummary }) {
  const about = [user.position, user.location].filter(Boolean).join(", ");
  const counts = [
    user.questions !== undefined && plural(user.questions, "question"),
    user.answers !== undefined && plural(user.answers, "answer"),
  ].filter(Boolean);

  return (
    <article className="flex h-full items-start gap-3.5 rounded-card bg-surface px-5 py-4">
      <Avatar name={user.name} size="medium" />
      <div className="min-w-0">
        <h2 className="text-xl leading-tight font-semibold wrap-anywhere">
          <Link href={`/users/${user.id}`} className="hover:underline">
            {user.name}
          </Link>
        </h2>
        {about && (
          <p className="mt-0.5 line-clamp-2 text-[0.9375rem] wrap-anywhere text-muted">
            {about}
          </p>
        )}
        {counts.length > 0 && (
          <p className="mt-1.5 text-sm">{counts.join(", ")}</p>
        )}
      </div>
    </article>
  );
}
