import type { User } from "./api/users";

/** Without an href it is shown as text only. */
export type ProfileLink = { label: string; href?: string };

/**
 * A user's website and accounts. People type these themselves, so only normal
 * web addresses become links, never something like "javascript:…".
 */
export function profileLinks({ website, github, x }: User): ProfileLink[] {
  const links: ProfileLink[] = [];
  if (website?.trim()) {
    const url = webUrl(website);
    const label = url ? url.host + url.pathname.replace(/\/$/, "") : website;
    links.push({ label, href: url?.href });
  }
  if (github?.trim()) links.push(account("GitHub", "https://github.com/", github));
  if (x?.trim()) links.push(account("X", "https://x.com/", x));
  return links;
}

/** Accepts a name, "@name" or the full address of the account. */
function account(site: string, base: string, value: string): ProfileLink {
  const name = value.trim().replace(/^@/, "");
  if (/^[\w-]+$/.test(name)) {
    return { label: `${site}: ${name}`, href: base + name };
  }
  const url = webUrl(value);
  return {
    label: `${site}: ${url ? url.host + url.pathname : name}`,
    href: url?.href,
  };
}

/** Null unless it is a normal web address. "https://" may be left out. */
export function webUrl(value: string) {
  const text = value.trim();
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(text);
  const url = URL.parse(hasScheme ? text : `https://${text}`);
  const isWeb = url?.protocol === "https:" || url?.protocol === "http:";
  return url && isWeb && url.hostname.includes(".") ? url : null;
}
