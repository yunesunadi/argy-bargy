"use client"; // reads the current address, so login can return to it

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { buttonStyles } from "@/components/ui/button";
import { authUrl, safeReturnPath } from "@/lib/return-to";

export function LoginLinks() {
  const pathname = usePathname();
  const params = useSearchParams();

  // Moving between login and register keeps the original page.
  const onAuthPage = pathname === "/login" || pathname === "/register";
  const next = safeReturnPath(
    onAuthPage ? params.get("next") : `${pathname}?${params}`,
  );

  return (
    <>
      <Link
        href={authUrl("/login", next)}
        className="inline-flex min-h-11 items-center px-3 font-medium hover:underline"
      >
        Log in
      </Link>
      <Link href={authUrl("/register", next)} className={buttonStyles("solid")}>
        Register
      </Link>
    </>
  );
}
