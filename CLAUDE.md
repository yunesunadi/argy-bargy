# Argy-Bargy

A StackOverflow-style Q&A platform: four FastAPI backends and a Next.js frontend. The frontend is being migrated from `frontend/` to `frontend-ui/`.

## Where things are

| Folder | Port | What it is |
|---|---|---|
| `question-service/` | 8000 | Questions and tags |
| `user-service/` | 8001 | Users, login; the only service that issues JWTs |
| `answer-service/` | 8002 | Answers and accepted answers (`right_answers`) |
| `interaction-service/` | 8003 | Comments, votes, bookmarks |
| `frontend-ui/` | 3000 | New Next.js frontend; all UI work goes here |
| `frontend/` | – | Old Jinja2 frontend. **Read-only reference: don't run, edit or support it** |

Read before working:

- `PROJECT_SPEC.md`: data models, every endpoint, auth, page behavior. Look here before guessing an API's shape.
- `frontend-ui/MIGRATION_PLAN.md`: migration steps, progress, decisions and design tokens.
- `frontend-ui/AGENTS.md`: rules for this Next.js version.
- `README.md`: setup and environment variables. Its frontend and `dev.sh` sections still describe the old frontend until step 11.

## How we work

- The user is learning Next.js through this migration. Do **one step of the plan at a time**, explain the new idea in plain words, then stop for review.
- Design a page in Claude Design and get the user's OK before coding it. The chosen look is "Debate"; the link is in the plan.
- Look up library APIs in Context7. For Next.js, also read `frontend-ui/node_modules/next/dist/docs/`, which matches the installed version.
- Tick off finished items in the plan. Keep `PROJECT_SPEC.md` in step with backend changes.
- Don't commit or push unless asked.

## Commands

```bash
./dev.sh                                  # four backends + frontend-ui, from the root

cd frontend-ui
npm run build && npx tsc --noEmit && npm run lint   # run before calling UI work done

cd <service> && source venv/bin/activate
alembic revision --autogenerate -m "describe change"
alembic upgrade head                      # changes the database in that service's .env
```

The local `.env` files expect PostgreSQL on `localhost:5432`. If it isn't running, endpoints that use the database return 500. Ask before starting it or running migrations. There are no automated tests yet; CI only builds Docker images.

## Backend rules

- Each service has its own database. Never read another service's tables; call its API with `httpx`. References such as `author_id` are plain integers without foreign keys.
- Get the user from `get_current_user_id` (`get_current_user` in `user-service`), never from the request body. Compare it with the row's owner before any update or delete.
- Creating something under a question or answer checks that the parent exists before saving and again after.
- Deletes trigger best-effort cleanup in other services. New data tied to a question or answer needs cleanup too.
- Pages need batch endpoints (`/by_ids`, `/stats_by_...`). Add one instead of calling an endpoint in a loop.
- Change `app/models.py` and add an Alembic migration together.
- Python uses 2-space indentation.

## Frontend rules (`frontend-ui/`)

- Call backends only on the server, through `lib/api/client.ts`. Never expose the JWT or backend URLs to browser code.
- Use Server Components by default. Add `"use client"` only for interaction or browser hooks, on the smallest component possible.
- `cacheComponents` is on: wrap anything that fetches or reads cookies or `searchParams` in `<Suspense>`.
- Cache only through `apiGetShared()`, and only data that everyone may see, never anything fetched with a token. An action that changes cached data passes its group (`questions`, `tags`, `users`) to `changeAndRefresh()`.
- Change data with Server Actions, and check the login inside each one.
- When catching errors around a fetch, call `unstable_rethrow(error)` first, as `client.ts` does.
- If a supporting service fails, show the page with a message (`ApiError`) instead of crashing.
- Style only with the tokens in `app/globals.css` (`bg-surface`, `text-muted`, `text-accent`); Tailwind's default colors are removed. Support light, dark and mobile.

## Security

- Question and answer bodies are user-written Markdown. Show them only through `components/post-body.tsx`, never as raw HTML. Show comments and "about me" as plain text.
- Never commit `.env*` files, except `.env.example`. Never print their values.
- Only `user-service` may hold `JWT_PRIVATE_KEY`.

## Later

LLM features are planned after the migration, probably as a separate `ai-service`. Posts are saved as Markdown partly for that reason.
