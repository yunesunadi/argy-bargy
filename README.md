# Argy-Bargy

A StackOverflow-style Q&A platform built as a set of independent **FastAPI microservices**. Users can register, ask questions, tag them, post answers, accept a "right" answer, comment, vote, and bookmark questions. A Next.js frontend aggregates the backend APIs into a single web UI.

## Architecture

```
                         ┌──────────────────────────┐
         Browser ──────▶ │  frontend-ui  (:3000)    │  Next.js, no database
                         │  aggregates backend APIs │
                         └────┬──────┬──────┬───────┘
                 fetch + JWT  │      │      │      │
          ┌───────────────────┘      │      │      └───────────────────┐
          ▼                          ▼      ▼                          ▼
 ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────────┐
 │ question-service │ │ user-service     │ │ answer-service   │ │ interaction-service  │
 │ :8000            │ │ :8001            │ │ :8002            │ │ :8003                │
 │ questions, tags  │ │ users, JWT login │ │ answers,         │ │ comments, votes,     │
 │                  │ │                  │ │ right_answers    │ │ bookmarks            │
 └────────┬─────────┘ └────────┬─────────┘ └────────┬─────────┘ └──────────┬───────────┘
          │   question ⇄ answer ⇄ interaction: parent checks, cleanup    │
          ▼                    ▼                    ▼                      ▼
      PostgreSQL           PostgreSQL           PostgreSQL             PostgreSQL
```

| Service | Port | Responsibility |
|---|---|---|
| `question-service` | 8000 | Questions and tags (`/questions`, `/tags`) |
| `user-service` | 8001 | Users, registration, login / JWT issuing (`/users`, `/login`, `/register`) |
| `answer-service` | 8002 | Answers and accepted answers (`/answers`, `/right_answers`) |
| `interaction-service` | 8003 | Comments, votes, bookmarks (`/comments`, `/votes`, `/bookmarks`) |
| `frontend-ui` | 3000 | Next.js web UI that calls the four APIs from its server |

Each backend serves interactive API docs at `/docs` (Swagger UI).

### Key design decisions

- **Database per service.** Each backend owns its own PostgreSQL database. There are no cross-service foreign keys; references to entities owned by another service (`author_id`, `user_id`, `question_id`, `entity_id`) are plain integer columns. Comments and votes are polymorphic via an `entity` enum (`question` | `answer`) plus `entity_id`.
- **RS256 JWT auth.** Only `user-service` issues tokens (payload `{"user_id": ..., "iss": "argy-bargy-user-service"}`), signed with an RSA private key that only it holds. All other services and the frontend verify tokens locally with the matching public key, so none of them can mint a token, even if compromised.
- **Synchronous inter-service calls (httpx).** Backends trust the JWT for identity and do not call `user-service` on writes. Creates check that the parent question or answer exists in its owning service. The other backend-to-backend calls are:
  - `answer-service` → `question-service`: on accepting an answer, to check that the caller wrote the question.
  - `question-service` → `answer-service`: on listing unanswered questions, to learn which questions have answers.
  - `question-service` → `answer-service` and `interaction-service`: after a question is deleted, to remove its answers, comments, votes and bookmarks.
  - `answer-service` → `interaction-service`: after answers are deleted, to remove their comments and votes.
  - `answer-service` → `question-service`, and `interaction-service` → `question-service` and `answer-service`: before that cleanup, to confirm the question or answers are really gone.
- **Delete cleanup is best effort.** It runs in the background after the delete succeeds. If a service is down at that moment, the cleanup is skipped and a warning is logged; it is not retried. The cleanup endpoints (`DELETE /answers/cleanup/by_question/{id}`, `DELETE /cleanup/questions/{id}`, `DELETE /cleanup/answers?ids=...`) need no token: each refuses with `409` unless the parent question or answer no longer exists, so all a caller can remove is leftover data.
- **Accepted answers.** Only a question's author can accept an answer, and a question has at most one accepted answer: accepting another one moves the mark.
- **One vote and one bookmark per user.** Unique constraints in `interaction-service` allow one vote per user on each question or answer and one bookmark per user on each question; a duplicate returns `409`.
- **Frontend as aggregator.** The frontend fans out to several services per page and stitches the results together. Backends therefore expose batch lookup endpoints (e.g. `/questions/by_ids`, `/users/info_by_user_ids`, `/answers/stats_by_question_ids`, `/votes/stats_by_entity_ids`). If a supporting service fails, the page still shows, with a message about what is missing.
- **Cookie session in the browser.** On login the frontend stores the JWT in an `httpOnly` `access_token` cookie and forwards it to backends as `Authorization: Bearer <token>`. Only the Next.js server calls the backends, so browser code never sees the token or their addresses.
- **Short shared cache.** The frontend remembers questions, tags and public user data for about a minute, and forgets them at once when someone changes them through the site. Anything tied to a login is never cached.

## Technology stack

| Layer | Technologies |
|---|---|
| Language / runtime | Python 3.12 (backends), Node.js 22 and TypeScript (frontend) |
| Backend framework | FastAPI, Uvicorn, Starlette |
| Data | PostgreSQL (hosted, such as Neon, or local), SQLAlchemy 2, Alembic, psycopg2 |
| Validation / config | Pydantic v2, pydantic-settings, python-dotenv |
| Auth | PyJWT + cryptography (RS256 JWT); pwdlib with Argon2 (password hashing) |
| Service-to-service | httpx |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4, Tiptap (editor), react-markdown, jose (JWT check) |
| Containers / CI | Docker, Docker Compose, GitHub Actions |

## Getting started

### Prerequisites

- Docker and Docker Compose (recommended), **or** Python 3.12 and Node.js 22 for running services locally
- Four PostgreSQL databases (one per backend). By default connections use `sslmode=require&channel_binding=require`, so a hosted provider such as Neon works out of the box; set `DATABASE_SSLMODE` to use a local Postgres without SSL.

### 1. Configure environment variables

Env files are git-ignored. Each service reads `.env` when run locally; Docker Compose uses `.env.dev`. The frontend uses `.env.local` and `.env.dev`. Create them in each service directory:

**Backends** (`question-service`, `user-service`, `answer-service`, `interaction-service`):

```env
DATABASE_HOSTNAME=your-db-host
DATABASE_PORT=5432
DATABASE_NAME=your_db_name
DATABASE_USERNAME=your_db_user
DATABASE_PASSWORD=your_db_password
# DATABASE_SSLMODE=require   # optional; default "require" (adds channel_binding=require). Use "disable" for a local Postgres.
```

Service-specific additions:

| Service | Extra variables |
|---|---|
| `user-service` | `ACCESS_TOKEN_EXPIRE_MINUTES=60`, `JWT_PRIVATE_KEY` |
| `question-service` | `JWT_PUBLIC_KEY`, `USER_SERVICE_BASE_URL`, `ANSWER_SERVICE_BASE_URL`, `INTERACTION_SERVICE_BASE_URL` |
| `answer-service` | `JWT_PUBLIC_KEY`, `USER_SERVICE_BASE_URL`, `QUESTION_SERVICE_BASE_URL`, `INTERACTION_SERVICE_BASE_URL` |
| `interaction-service` | `JWT_PUBLIC_KEY`, `USER_SERVICE_BASE_URL`, `QUESTION_SERVICE_BASE_URL`, `ANSWER_SERVICE_BASE_URL` |

In the backends, `USER_SERVICE_BASE_URL` is only used for the login URL in Swagger UI's **Authorize** dialog.

**Frontend** (`frontend-ui/.env.local`; `frontend-ui/.env.example` is a template):

```env
QUESTION_SERVICE_BASE_URL=http://127.0.0.1:8000
USER_SERVICE_BASE_URL=http://127.0.0.1:8001
ANSWER_SERVICE_BASE_URL=http://127.0.0.1:8002
INTERACTION_SERVICE_BASE_URL=http://127.0.0.1:8003
JWT_PUBLIC_KEY="-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----"
# DISPLAY_TIMEZONE=Asia/Bangkok   # optional; IANA zone used to display dates
```

**JWT keys.** `user-service` needs `JWT_PRIVATE_KEY`; the other four need the matching `JWT_PUBLIC_KEY` (PEM, either multi-line in double quotes or on one line with literal `\n`). Generate an RSA key pair, for example with OpenSSL:

```bash
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out jwt_private.pem
openssl pkey -in jwt_private.pem -pubout -out jwt_public.pem
awk '{printf "%s\\n", $0}' jwt_private.pem   # one-line form for JWT_PRIVATE_KEY
awk '{printf "%s\\n", $0}' jwt_public.pem    # one-line form for JWT_PUBLIC_KEY
```

Put the private key in `user-service`'s `.env` / `.env.dev` and the public key in the other four, then delete the `.pem` files. Use a separate pair per environment. Rotating the key logs everyone out.

In production, set the same variables in your hosting platform's secret store. Only user-service should ever get the private key.

Base URLs default to `http://127.0.0.1:800x` when omitted, which suits local runs. Inside Docker Compose, point them at the container names on the internal port instead, e.g. `USER_SERVICE_BASE_URL=http://user-service:8000`. If a backend's base URL for another service is wrong, the features that need that service fail: answering, commenting, voting, bookmarking, accepting an answer and the unanswered list. Delete cleanup is skipped with a logged warning.

### 2. Run the database migrations

Run once per backend, from the service directory, and again whenever new migrations are pulled:

```bash
cd user-service && source venv/bin/activate
alembic upgrade head
```

This migrates the database configured in that directory's `.env`. To migrate the Docker Compose database (`.env.dev`), run it inside the container instead:

```bash
docker compose -f docker-compose-dev.yml exec interaction-service alembic upgrade head
```

> **Note:** the `interaction-service` migration `a351169f596d` adds the one-vote / one-bookmark unique constraints. It first **deletes existing duplicate votes and bookmarks**, keeping the oldest of each. Back up the database first if you need those rows. The `question-service` migration `2c824203deb8` makes tag names unique, ignoring upper and lower case. It **fails without changing anything** if two tags already share a name; rename one first.

### 3a. Run everything with Docker Compose

```bash
docker compose -f docker-compose-dev.yml up --build
```

Source directories are mounted as volumes and every service reloads, so code changes apply immediately. Open the app at <http://localhost:3000>.

The frontend container keeps its own `node_modules`. After `package.json` changes, give it a fresh one with `up --build --renew-anon-volumes`.

`./dev.sh` and Compose use the same ports, so run one at a time.

### 3b. Run all services locally (without Docker)

Once each backend has a `venv/` with its requirements installed (see 3c) and a `.env`, and `frontend-ui` has its packages (`npm install`) and a `.env.local`, start all five from the project root:

```bash
./dev.sh
```

Each service reloads on changes, runs on its port from the service table, and has its name in front of its log lines. Services without a `venv/` (or `node_modules/`) are skipped. Ctrl-C stops them all.

### 3c. Run a single service locally

For a backend, run from inside its directory, because backend configs read `.env` relative to the current working directory:

```bash
cd question-service
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Use the port from the service table so the default base URLs line up.

For the frontend:

```bash
cd frontend-ui
npm install
npm run dev
```

### 4. Build the frontend for production

```bash
docker build -t frontend-ui ./frontend-ui
```

The image holds only the built server, no source code and no settings. Pass the frontend variables from step 1 when starting it, for example with `docker run --env-file`, which needs `JWT_PUBLIC_KEY` on one line with literal `\n` and **without quotes**. The login cookie is sent only over HTTPS, so put the site behind HTTPS (most browsers make an exception for `localhost`).

## Development workflow

- **Database changes:** edit `app/models.py`, then generate and apply a migration from the service directory:
  ```bash
  alembic revision --autogenerate -m "describe change"
  alembic upgrade head
  ```
  `alembic/env.py` builds the database URL from `app.config.settings` and autogenerates from `app.models.Base.metadata`.
- **Adding a UI feature:** usually means adding a batch/lookup endpoint to the owning backend, a matching function in `frontend-ui/lib/api/`, then using it in a page or component.
- **Frontend conventions:** pages are Server Components; changes go through Server Actions in `lib/actions/`, which check the login. Colors and fonts are tokens in `app/globals.css`. Posts are Markdown and are shown only through `components/post-body.tsx`.
- **Dates:** backends return UTC timestamps; `frontend-ui/lib/format.ts` converts them to `DISPLAY_TIMEZONE` for display.
- **Pagination:** some lists are paginated by the backend (`limit` / `skip` / `search` plus a `/count` endpoint); others are fetched whole and cut into pages in the frontend with `slicePage`.
- **Frontend checks:** run `npm run build && npx tsc --noEmit && npm run lint` in `frontend-ui/`.
- **Code style:** Python is indented with 2 spaces.
- **CI:** `.github/workflows/ci.yml` builds the Docker image of each service on pushes and pull requests to `main`. There are no automated tests yet.

## Directory structure

```
argy-bargy-microservices/
├── docker-compose-dev.yml      # Dev stack: all five services with hot reload
├── dev.sh                      # Run all five services locally (no Docker)
├── .github/workflows/ci.yml    # Docker build check per service
├── question-service/           # Questions & tags API
├── user-service/               # Users & authentication API
├── answer-service/             # Answers & accepted answers API
├── interaction-service/        # Comments, votes & bookmarks API
└── frontend-ui/                # Next.js web UI
```

Every backend service follows the same layout:

```
<service>/
├── Dockerfile
├── requirements.txt
├── alembic.ini
├── alembic/                # Migration environment and versions
└── app/
    ├── main.py             # FastAPI app and router registration
    ├── config.py           # pydantic-settings configuration
    ├── database.py         # SQLAlchemy engine and session
    ├── models.py           # ORM models
    ├── schemas.py          # Pydantic request/response models
    ├── oauth2.py           # JWT handling (get_current_user_id; get_current_user in user-service)
    ├── enums.py            # Entity and vote types (only in interaction-service)
    ├── utils.py            # Password hashing (only in user-service)
    ├── routers/            # API endpoints
    └── clients/            # httpx clients for other services (not in user-service)
```

The frontend has no database or migrations:

```
frontend-ui/
├── Dockerfile              # Dev server and production image
├── next.config.ts
├── app/                    # Pages, one folder per address; globals.css has the design tokens
├── components/             # What pages are made of
└── lib/
    ├── api/                # One module per backend resource; client.ts makes every request
    ├── actions/            # Server Actions: everything that changes data
    ├── session.ts          # Login cookie and JWT check
    └── *.ts                # Combine data from several services for a page, plus small helpers
```
