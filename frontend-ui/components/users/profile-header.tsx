import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { buttonStyles } from "@/components/ui/button";
import type { User } from "@/lib/api/users";
import { formatDate } from "@/lib/format";
import { profileLinks } from "@/lib/profile-links";

export function ProfileHeader({ user, isOwn }: { user: User; isOwn: boolean }) {
  const about = [user.position, user.location].filter(Boolean).join(", ");

  return (
    <section
      aria-label="Profile"
      className="rounded-card rounded-bl-sm bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={user.name} size="large" />
        <div className="min-w-0 flex-[1_1_200px]">
          <h1 className="text-[2rem] leading-[1.05] font-extrabold tracking-tight wrap-anywhere sm:text-[2.5rem]">
            {user.name}
          </h1>
          {about && <p className="mt-1 wrap-anywhere text-muted">{about}</p>}
        </div>
        {isOwn && (
          <Link href="/profile/edit" className={buttonStyles("outline")}>
            Edit profile
          </Link>
        )}
      </div>
      {user.about_me?.trim() && (
        // Plain text: React escapes it, so any HTML shows as typed.
        <p className="mt-4 max-w-[66ch] wrap-anywhere whitespace-pre-line">
          {user.about_me.trim()}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4.5 text-sm">
        {profileLinks(user).map(({ label, href }) =>
          href ? (
            <a
              key={label}
              href={href}
              rel="nofollow ugc noreferrer"
              className="py-1 font-medium wrap-anywhere text-link hover:underline"
            >
              {label}
            </a>
          ) : (
            <span key={label} className="py-1 wrap-anywhere">
              {label}
            </span>
          ),
        )}
        <span className="py-1 text-muted">
          Member since{" "}
          <time dateTime={user.created_at}>{formatDate(user.created_at)}</time>
        </span>
      </div>
    </section>
  );
}
