# Migration plan: `frontend` (FastAPI + Jinja2) → `frontend-ui` (Next.js)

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
| Showing posts | `react-markdown` for Markdown, sanitized HTML for old posts | Closes the stored XSS hole |
| Caching | None until the last step | Simpler to learn once every page that changes data exists |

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

The Unanswered tab compares the two services' results on the Next.js server. The old page sent every unanswered ID back in the URL, which would fail once there were too many.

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

- `components/post-body.tsx` is the only place that shows post HTML. It keeps a short list of safe tags and drops everything else, including copied styling and images.
- Answers: accepted first, then the best score (votes for minus against). Comments: oldest first. The old page showed the newest first for both.
- The user's own votes and bookmark appear in step 8, together with the buttons.

### 6. Editor and asking a question
- [ ] Backend: `body_format` (`html` or `markdown`, default `html`) on questions and answers, plus length limits
- [ ] Reusable Tiptap editor with code blocks, links, lists and quotes
- [ ] Ask page with a tag picker that can reach every tag
- [ ] Keep what the user typed when submitting fails

**Learn:** Client Components, form state, a database migration.

Old posts stay HTML. Opening one in the new editor and saving it converts it to Markdown.

### 7. Answers, comments, editing and deleting
- [ ] Post, edit and delete answers; edit and delete questions
- [ ] Add and delete comments
- [ ] Show a login prompt instead of the answer box when logged out

**Learn:** refreshing the page after a change, ownership checks.

### 8. Votes, bookmarks and accepted answers
- [ ] Vote, bookmark and accept without a page reload

**Learn:** `useOptimistic` and undoing a change when the server refuses it.

### 9. Tags
- [ ] List, detail, create, edit
- [ ] Backend: `/tags/count`, so search and pagination cover every tag

**Learn:** reusing the pieces from earlier steps.

### 10. Users and profiles
- [ ] User list and public profiles, with the ten activity tabs sharing one layout
- [ ] Own profile: edit details, email and password
- [ ] "About me" shown as plain text
- [ ] Backend: `/users/count`, and stop returning emails publicly

**Learn:** nested layouts, dynamic segments for tabs.

The old `user.py` is 1,841 lines, mostly because the tabs repeat the same code. This step may be split in two.

### 11. Switch over
- [ ] Go through every page and endpoint in `PROJECT_SPEC.md` and confirm it is covered
- [ ] Browser tests for the main journeys: register, ask, answer, vote, accept
- [ ] Convert remaining HTML posts to Markdown, after a database backup
- [ ] Add caching where it helps
- [ ] Dockerfile, Compose, CI, README and spec
- [ ] Decide whether to keep or delete the old `frontend` folder

**Learn:** Cache Components, `use cache`, tags and `updateTag`.

## Not included

LLM features, rate limits and background jobs come after the migration. Saving posts as Markdown in step 6 prepares for them.
