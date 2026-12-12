const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: process.env.DISPLAY_TIMEZONE ?? "Asia/Bangkok",
});

/** "2026-12-12T07:03:08Z" becomes "12 Dec 2026". */
export function formatDate(iso: string) {
  return dateFormat.format(new Date(iso));
}

/** 1, "answer" becomes "1 answer"; 3 becomes "3 answers". */
export function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** "Thiri Aung" becomes "TA". */
export function initials(name = "?") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0])
    .join("")
    .toUpperCase();
}
