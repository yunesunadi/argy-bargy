import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { buttonStyles } from "@/components/ui/button";
import { logOut } from "@/lib/actions/auth";
import { getCurrentUser } from "@/lib/session";
import { LoginLinks } from "./login-links";

/** The right side of the header, for visitors and for logged-in users. */
export async function AccountMenu() {
  const user = await getCurrentUser();
  if (!user) return <LoginLinks />;

  return (
    <div className="flex items-center gap-2 sm:gap-4">
      {user.name && (
        <Link
          href={`/users/${user.id}`}
          aria-label={`${user.name}, your profile`}
          className="flex min-h-11 min-w-11 items-center justify-center gap-2.5 font-semibold hover:underline"
        >
          <Avatar name={user.name} />
          <span className="hidden max-w-40 truncate sm:inline">{user.name}</span>
        </Link>
      )}
      {/* A form, not a link: Next.js may load links before they are clicked. */}
      <form action={logOut}>
        <button type="submit" className={buttonStyles("outline")}>
          Log out
        </button>
      </form>
    </div>
  );
}
