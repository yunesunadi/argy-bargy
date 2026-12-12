// user-service enforces the same limits.
export const MAX_NAME = 60;
/** Position, location and the account names on other sites. */
export const MAX_SHORT_TEXT = 60;
export const MAX_ABOUT_ME = 1_000;
export const MAX_WEBSITE = 200;
export const MIN_PASSWORD = 8;

export const EMAIL_HINT = "Enter a full email address, like name@example.com.";

export function isEmail(text: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
}

/** What is wrong with a new password and its repeat, if anything. */
export function checkNewPassword(password: string, confirm: string) {
  // Spreading counts an emoji as one character, as user-service does.
  if ([...password].length < MIN_PASSWORD) {
    return { password: `Use at least ${MIN_PASSWORD} characters.` };
  }
  if (password !== confirm) return { confirm: "The passwords do not match." };
  return {};
}
