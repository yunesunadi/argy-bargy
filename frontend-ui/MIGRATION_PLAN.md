# Migration plan: `frontend` (FastAPI + Jinja2) → `frontend-ui` (Next.js)

**Finished on 2026-12-12.** The old `frontend` folder is deleted; commit `fc53939` is the last one that has it.

We migrate one step at a time. A step is finished only when it works in the browser and you understand how. The old `frontend` folder is a read-only reference: we read its code to see what each page does, but don't run, change or support it.

## How each step works

1. **Learn:** a short explanation of the one or two new ideas in the step.
2. **Design:** design the page in Claude Design; you review it before any code is written.
3. **Docs:** check Context7 and the guides in `node_modules/next/dist/docs/` (these match the installed version exactly).
4. **Build:** a small change you can read in one sitting.
5. **Check:** test in the browser against what the old code and `PROJECT_SPEC.md` describe, including errors, empty lists and mobile.
6. **Stop:** you review and commit before the next step starts.

## Decisions

| Topic | Choice | Reason |
|---|---|---|
| Backend calls | From the Next.js server only | Keeps the login token out of browser JavaScript, as today |
| Reading data | Server Components | Replaces the FastAPI routers that gather data for templates |
| Changing data | Server Actions | Replaces form POSTs and `activity.js` |
| Login | Same JWT in an `httpOnly` cookie, verified with `jose` and `JWT_PUBLIC_KEY` | No change to the backends |
| Styling | Tailwind CSS 4 with design tokens in `globals.css` | Already installed; one place to change the theme |
| Editor | Tiptap 3 with `@tiptap/markdown` | Made for React; friendly editing, with Markdown saved |
| Showing posts | `react-markdown` | Closes the stored XSS hole |
| Caching | Only questions, tags and public user data, for about a minute | They are the same for everyone, read on most pages and change rarely |

Tiptap replaces the earlier EasyMDE suggestion, which was for the Jinja2 pages.

## Steps

### 1. Design direction
- [x] Try a few visual directions for the question list in Claude Design and choose one
- [x] Settle colors, type, spacing, light and dark mode, and the basic components

**Chosen:** "Debate" with tighter cards. [Open the designs](https://claude.ai/artifact/6VrqimYaGXU1cTA3uMz4gV) (private to the owner).

| Token | Light | Dark | Used for |
|---|---|---|---|
| `ground` | `#D9E8FF` | `#10121F` | Page background |
| `surface` | `#FFFFFF` | `#1E2136` | Cards, inputs |
| `ink` | `#16162B` | `#F0F2FA` | Main text |
| `muted` | `#4A4F6E` | `#B3B9D3` | Secondary text |
| `accent` | `#BC2A15` | `#FF8B75` | Main action, errors, "0 answers" |
| `onaccent` | `#FFFFFF` | `#16162B` | Text on accent |
| `link` | `#2B3FA8` | `#A9BEFF` | Links, tags, focus ring |
| `soft` | `#D9E8FF` | `#323A5E` | "Answered" badge |
| `border` | `#16162B` | `#8189AD` | Input and button outlines |
| `solid` | `#16162B` | `#F0F2FA` | Active tab, accepted badge, avatar |
| `onsolid` | `#FFFFFF` | `#16162B` | Text on solid |
| `success` | `#1B6B4A` | `#7FDDB0` | Success messages |
| `warning` | `#7A4E00` | `#F2C063` | Warning messages |
| `scrim` | `#10121F` at 60% | same | Dims the page behind a dialog |

- **Fonts:** Bricolage Grotesque (600, 800) for headings, Figtree (400, 500, 600) for everything else
- **Text sizes:** 48px page title, 20px card title, 16px body, 14px details
- **Corners:** fully rounded buttons, inputs and badges; cards 20px with a 4px bottom-left corner, like a speech bubble
- **Cards:** 16px/20px padding, 12px apart, preview text limited to two lines
- **Votes:** shown as "14 for, 2 against"

**Learn:** design tokens.

### 2. Foundation
- [x] Tokens and fonts in `globals.css`, root layout, navigation, footer
- [x] Backend URLs in `.env.local`, and a committed `.env.example`
- [x] One server-only API client with timeouts and typed errors
- [x] Loading, error and not-found pages
- [x] Add `frontend-ui` to `dev.sh`

**Learn:** App Router layouts, Server and Client Components.

### 3. Question list
- [x] `/questions` with search, pagination, author, vote and answer counts
- [x] `/questions/unanswered`
- [x] Keep showing the page with a warning when a supporting service is down

**Learn:** async Server Components, parallel fetching, `Suspense`, `searchParams`.

New addresses: `/questions/{id}`, `/questions/ask`, `/tags/{id}` and `/users/{id}`. Links to them already exist, and later steps build the pages.

The Unanswered tab compares the two services' results on the Next.js server. The old page sent every unanswered ID back in the URL, which would fail once there were too many. (Changed after the migration: `question-service` now does this itself.)

### 4. Login
- [x] Register, log in, log out
- [x] Session helper, and the signed-in user in the navigation
- [x] Return to the original page after login

**Learn:** Server Actions, `useActionState`, cookies, checking login on the server.

- `getSession()` in `lib/session.ts` gives the user ID and token; `getCurrentUser()` adds the name. Server Actions in later steps start with `getSession()`.
- `/login?next=/some/page` returns there after login, only within this site. Pages that need a login add `&required=1` to show "Log in first".
- The login cookie ends when the token does. The old one had no expiry.

### 5. Question page, read only
- [x] Question, answers, comments, votes, bookmarks, accepted answer
- [x] One safe component for showing post content
- [x] Comments shown as plain text

**Learn:** dynamic routes, streaming, safe content rendering.

- `components/post-body.tsx` is the only place that shows a post. It allows a short list of tags and drops images.
- Answers: accepted first, then the best score (votes for minus against). Comments: oldest first. The old page showed the newest first for both.
- The user's own votes and bookmark appear in step 8, together with the buttons.

### 6. Editor and asking a question
- [x] Backend: length limits on questions and answers
- [x] Convert the old HTML posts to Markdown, after a backup
- [x] Reusable Tiptap editor with code blocks, links, lists and quotes
- [x] Ask page with a tag picker that can reach every tag
- [x] Keep what the user typed when submitting fails

**Learn:** Client Components, form state, converting stored data.

- `components/editor/editor-field.tsx` is the reusable editor. It sends Markdown through a hidden input. `extensions.ts` keeps typed text such as `# comment` from turning into formatting.
- Every post is Markdown; there is no `body_format` column. Extremely nested posts show as plain text, because reading them could freeze the site.
- Limits: title 150, body 30,000 characters, 1 to 4 tags. They are in `lib/post-limits.ts` and in both services' `schemas.py`; change them together.
- `/api/tags` lets the tag picker search without showing the backend's address to the browser.
- No underline (Markdown has none) and no images.

The old posts in the local database were converted on 2026-12-12. Any other database with HTML posts needs the same before it uses `frontend-ui`.

### 7. Answers, comments, editing and deleting
- [x] Post, edit and delete answers; edit and delete questions
- [x] Add and delete comments
- [x] Show a login prompt instead of the answer box when logged out

**Learn:** refreshing the page after a change, ownership checks.

- `changeAndRefresh()` in `lib/actions/change.ts` checks the login, makes one change and calls `refresh()`. Later actions can use it too. The backend does the ownership check; the page only decides which buttons to show.
- `components/forms/` has the shared parts: `DeleteButton` (asks first), `FormProblem` and `callServer`, which keeps the text when our server can't be reached.
- `/questions/{id}/edit` uses the same form as the Ask page. Answers are edited in place.
- Comments: 1 to 1,000 characters, in `lib/post-limits.ts` and interaction-service's `schemas.py`.
- The editor can't keep tables or images, and turns `#` and `##` headings into normal text. It can't create them either, so this only affects posts sent straight to the API.

### 8. Votes, bookmarks and accepted answers
- [x] Vote, bookmark and accept without a page reload

**Learn:** `useOptimistic` and undoing a change when the server refuses it.

- `useInstantChange()` in `components/forms/` shows a change at once and goes back by itself when saving fails. Votes, bookmarks and accepting all use it.
- The actions say what the result should be ("a vote for"), so sending one twice is harmless. They look up the vote's ID themselves.
- Clicking the other side switches a vote, through the new `PUT /votes/{id}`.
- Voting and accepting don't refresh the page. Answers keep their order until the next refresh, so they don't jump while someone reads.
- They use `changeAsUser()`, which is `changeAndRefresh()` without the refresh.

### 9. Tags
- [x] List, detail, create, edit
- [x] Backend: `/tags/count`, so search and pagination cover every tag
- [x] Backend: pages and a count for a tag's questions, limits for tags, no duplicate names

**Learn:** reusing the pieces from earlier steps.

- `components/lists/` has what every list page needs: search box, page numbers and the "nothing here" card. `lib/list-url.ts` reads and builds their addresses. Use both for the user list.
- `QuestionResults` shows one page of questions from any source. The question lists and the tag page use it, and the profile tabs can too.
- `findById()` turns an ID from the URL into a row, or null when there is none.
- New forms can use `useFreshForm()`, `useShowProblem()` and `TextAreaField`.
- Limits: name 35, description 500 characters, in `lib/post-limits.ts` and question-service's `schemas.py`.
- Two people creating the same tag at the same moment could both succeed. Only a unique index, which needs a migration, can prevent that.

### 10. Users and profiles
Split in two: 10a is everything except editing, 10b is editing your own profile.

- [x] 10a: User list and public profiles, with the ten activity tabs sharing one layout
- [x] 10a: "About me" shown as plain text
- [x] 10a: Backend: `/users/count`, and stop returning emails publicly
- [x] 10b: Own profile: edit details, email and password

**Learn:** nested layouts, dynamic segments for tabs, several forms on one page.

- `app/users/[id]/layout.tsx` draws the profile and the tabs and stays in place; `[tab]/page.tsx` is one file for all ten lists. `tab-results.tsx` says how each tab differs. The old `user.py` repeated that code in 1,841 lines.
- `lib/profile-tabs.ts` holds the tabs and their addresses, such as `/users/4/answers`. Comments and Votes have a second row of tabs.
- `ListResults` in `components/lists/` shows one page of any list: count, cards, page numbers, empty and error messages.
- `profileLinks()` only turns normal web addresses into links. The old page linked anything, even `javascript:`.
- Only `GET /users/me` returns an email, and only your own.
- Bookmarks and votes are public, as on the old site.
- `ScrollToLinkedAnswer` makes links such as `/questions/15#answer-9` work, because answers load after the page.
- `/profile/edit` has three cards (details, email, password), each with its own action, errors and save button. `profile-form.tsx` holds what they share.
- Changing the email needs the current password. user-service answers a wrong one with 403, because `changeAsUser` reads 401 as "logged out".
- Leaving the page empties the password fields and "saved" messages. Next.js would otherwise keep them. Unsaved details stay.
- `lib/account-rules.ts` has the length limits and password rule, also used by registration. user-service enforces the same ones.
- Changing the password doesn't log out other devices: the services check tokens without asking user-service.

### 11. Switch over
Split in four, one at a time:

- [x] 11a: Go through every page and endpoint in `PROJECT_SPEC.md` and confirm it is covered
- [x] 11b: Add caching where it helps
- [x] 11c: Dockerfile, Compose, CI, README and spec
- [x] 11d: Decide whether to keep or delete the old `frontend` folder (deleted)

**Learn:** Cache Components, `use cache`, tags and `updateTag`.

- Old addresses such as `/questions/detail/15` and `/users/profile` don't work any more, and there are no redirects. Everything uses the new ones.
- Left out on purpose: `per_page` in the address, deleting a comment from the profile (do it on the question page), and `GET /logout`, which any link or prefetch could trigger. Logging out is a button.
- No frontend uses `PUT /comments/{id}`. It still exists in the backend and could be removed. (`/questions/unanswered` and its count were unused too, but the Unanswered page uses them again.)
- `apiGetShared()` in `lib/api/client.ts` caches an answer for every visitor, in one of three groups: `questions`, `tags`, `users`. An action that changes one names it in `changeAndRefresh()`, which empties the group, so the change shows at once.
- Not cached: anything that depends on the login, and answers, comments, votes and bookmarks, which change often.
- A change made outside this app, such as directly through a backend, can take a minute or more to show. The cache is in memory, so with several copies of the frontend each would have its own.
- The frontend image has two targets: `dev` for Compose and the default for real use, which holds only Next.js's `standalone` output. `npm start` warns about that setting; use the image instead.
- Compose and CI no longer run or build the old `frontend`. Compose needs `frontend-ui/.env.dev`.

## Not included

LLM features, rate limits and background jobs come after the migration. Saving posts as Markdown in step 6 prepares for them.
