export const HOME = "/questions";

/**
 * Where to go after login. The value comes from the URL, so anyone can put
 * anything in it: accept only pages of this site, or go to the question list.
 */
export function safeReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return HOME;

  const base = "http://this-site.invalid";
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return HOME;
  }
  // Browsers read "//evil.com" and "/\evil.com" as another site.
  if (url.origin !== base || url.pathname.startsWith("//")) return HOME;
  if (url.pathname === "/login" || url.pathname === "/register") return HOME;
  return url.pathname + url.search;
}

/** A link to the login or register page that remembers where to go next. */
export function authUrl(page: "/login" | "/register", returnTo: string) {
  if (returnTo === HOME) return page;
  return `${page}?${new URLSearchParams({ next: returnTo })}`;
}

/** For pages that need a login. The login page then explains why it appeared. */
export function loginRequiredUrl(returnTo: string) {
  return `/login?${new URLSearchParams({ next: returnTo, required: "1" })}`;
}
