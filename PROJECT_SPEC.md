# PROJECT_SPEC.md

This file describes how Argy-Bargy currently works. It records implemented behavior only, verified against the code (as of 2026-12-13). It is not a roadmap.

## Overview

Argy-Bargy is a StackOverflow-style Q&A platform. Users register, log in, ask questions with tags, answer them, accept one answer per question, comment on questions and answers, vote on questions and answers, and bookmark questions.

The system is four independent FastAPI backends and a Next.js frontend, each in its own top-level directory with its own packages, `Dockerfile` and env files:

| Service | Dev port | Owns | Database |
|---|---|---|---|
| `question-service` | 8000 | `questions`, `tags` | own PostgreSQL |
| `user-service` | 8001 | `users`, JWT issuing | own PostgreSQL |
| `answer-service` | 8002 | `answers`, `right_answers` (accepted answers) | own PostgreSQL |
| `interaction-service` | 8003 | `comments`, `votes`, `bookmarks` | own PostgreSQL |
| `frontend-ui` | 3000 | nothing; Next.js web UI | none |

Every backend exposes `GET /` returning `{"message": "<Name> service is running..."}`, serves Swagger UI at `/docs`, and enables CORS for all origins, methods and headers with credentials allowed.

## Services and data ownership

**Database per service, no cross-service foreign keys.** Each backend connects to its own PostgreSQL database. References to entities owned by another service are plain integer columns (`author_id`, `user_id`, `question_id`, `entity_id`) with no database constraint; consistency across services is kept by the parent checks and delete cleanup described under [Inter-service communication](#inter-service-communication). The only foreign key in the system is inside answer-service (`right_answers.answer_id` → `answers.id`).

Every table has `id` (integer primary key) and `created_at` / `updated_at` (`TIMESTAMP WITH TIME ZONE`, not null, server default `now()`; `updated_at` is also set to `now()` by the ORM on update). Those columns are omitted from the tables below.

### user-service

`users`:

| Column | Type | Notes |
|---|---|---|
| `name` | string, not null | |
| `email` | string, not null, unique | login identifier |
| `password` | string, not null | Argon2 hash (pwdlib); never returned by the API |
| `location`, `position`, `website`, `x`, `github` | string, nullable | profile fields |
| `about_me` | text, nullable | |

### question-service

`questions`:

| Column | Type | Notes |
|---|---|---|
| `title` | string, not null | |
| `body` | text, not null | Markdown |
| `tags` | `ARRAY(Integer)`, not null | tag IDs; checked against `tags` by the API when a question is saved, not by the database |
| `author_id` | integer, not null | user ID from the JWT |

`tags`:

| Column | Type | Notes |
|---|---|---|
| `name` | string, not null | unique ignoring upper and lower case (unique index `uq_tags_lower_name` on `lower(name)`); immutable via the API |
| `description` | text, not null | |
| `user_id` | integer, not null | creator; only the creator can edit the tag |

Indexes on `questions`: `author_id`, `created_at`, and a GIN index on `tags` for finding one tag inside the array.

When a question is returned with expanded tags, the `tags` array is resolved to `{id, name, description}` objects; IDs that match no tag are omitted.

### answer-service

`answers`:

| Column | Type | Notes |
|---|---|---|
| `body` | text, not null | Markdown |
| `question_id` | integer, not null | question in question-service |
| `author_id` | integer, not null | user ID from the JWT |

`right_answers` (accepted answers):

| Column | Type | Notes |
|---|---|---|
| `answer_id` | integer, not null, unique | FK `answers.id` `ON DELETE CASCADE` |
| `user_id` | integer, not null | the user who accepted it (the question's author at the time) |

Indexes: `answers.question_id`, `answers.author_id` and `right_answers.user_id`.

A question has at most one `right_answers` row across its answers; this is enforced by `POST /right_answers/`, not by a constraint.

### interaction-service

`comments`:

| Column | Type | Notes |
|---|---|---|
| `body` | text, not null | |
| `entity` | `EntityType`: `question` \| `answer` | polymorphic parent type |
| `entity_id` | integer, not null | question or answer ID |
| `author_id` | integer, not null | user ID from the JWT |

`votes`:

| Column | Type | Notes |
|---|---|---|
| `entity` | `EntityType`: `question` \| `answer` | |
| `entity_id` | integer, not null | |
| `type` | `VoteType`: `up` \| `down` | |
| `user_id` | integer, not null | |

Unique constraint `uq_votes_entity_entity_id_user_id` on (`entity`, `entity_id`, `user_id`): one vote per user per question or answer, whatever its type.

`bookmarks`:

| Column | Type | Notes |
|---|---|---|
| `question_id` | integer, not null | |
| `user_id` | integer, not null | |

Unique constraint `uq_bookmarks_question_id_user_id` on (`question_id`, `user_id`).

Indexes: `comments` (`entity`, `entity_id`), `comments.author_id`, `votes.user_id` and `bookmarks.user_id`. Lookups of votes by post and bookmarks by question use the unique constraints, which are indexes too.

`entity` and `type` are plain string columns that hold the enum names in upper case (`QUESTION`, `UP`). The ORM maps them to the `EntityType` / `VoteType` Python enums (`native_enum=False`), and the API uses the lowercase values. Migration `a351169f596d` adds both unique constraints after deleting existing duplicate votes and bookmarks, keeping the oldest row of each group.

## Authentication

**Auth is an RS256 JWT issued only by user-service.** `POST /login` and `POST /register` return `{"access_token": ..., "token_type": "bearer"}`. The token payload is `{"user_id": <int>, "exp": <now + ACCESS_TOKEN_EXPIRE_MINUTES>, "iss": "argy-bargy-user-service"}`, signed with `JWT_PRIVATE_KEY`. user-service derives its public key from the private key.

**Every other service verifies locally.** The three other backends and the frontend hold only `JWT_PUBLIC_KEY` and cannot mint tokens. `ALGORITHM = "RS256"` and `TOKEN_ISSUER = "argy-bargy-user-service"` are constants in each `oauth2.py` (and in `frontend-ui/lib/session.ts`), not settings. Keys are PEM strings in env; a literal `\n` is converted to a newline.

**Backends trust the token as proof of identity.** `get_current_user_id` in question-, answer- and interaction-service decodes the Bearer token (signature, expiry, issuer) and returns `user_id` as an int with no database or user-service lookup. Only user-service's `get_current_user` loads the `User` row, and returns 401 if it no longer exists. A missing, invalid, expired or wrong-issuer token gets `401` with `WWW-Authenticate: Bearer`.

In the backends, `USER_SERVICE_BASE_URL` is used only as the Swagger `tokenUrl` (`{user_service}/login`). There is no user-delete endpoint.

**Ownership checks** are done by comparing the token's `user_id` with the row's owner column:

| Resource | Owner column | Who may change it |
|---|---|---|
| question | `author_id` | author: update, delete |
| tag | `user_id` | creator: update description |
| answer | `author_id` | author: update, delete |
| accepted answer | question's `author_id` (create), `right_answers.user_id` (delete) | question author accepts; the accepting user removes |
| comment | `author_id` | author: update, delete |
| vote | `user_id` | owner: update, delete |
| bookmark | `user_id` | owner: delete |

## Inter-service communication

**All inter-service calls are synchronous httpx requests.** Backends create a short-lived `httpx.Client` per call (5 s timeout for reads, 10 s for cleanup). Backends never call user-service on writes, so a user-service outage does not block creating or changing content.

**Error translation for existence checks.** A connection failure becomes `503`; a `404` from the owning service means "does not exist"; any other non-2xx status becomes `502`.

### Unanswered questions

`GET /questions/unanswered` and its `/count` (question-service) load the answered question IDs with `GET {answer_service}/answers/question_ids_list` (`question-service/app/clients/answer_client.py`) and exclude them in their own query. Without those IDs the list can't be right, so a failure returns `503` or `502` instead of a guess.

### Parent existence checks on create

- `POST /answers/` checks the question with `GET {question_service}/questions/{id}` (`answer-service/app/clients/question_client.py`).
- `POST /comments/`, `POST /votes/` and `POST /bookmarks/` check the parent with `ensure_entity_exists` (`interaction-service/app/clients/content_client.py`): questions via `GET {question_service}/questions/{id}`, answers via `GET {answer_service}/answers/by_ids?ids={id}`.

A missing parent returns `404`. After the commit, each create re-checks the parent (`question_still_exists` / `entity_still_exists`) and deletes the new row and returns `404` if the parent disappeared meanwhile; this closes the race with delete cleanup. If the re-check cannot reach the owning service, the row is kept and a warning is logged.

### Accepting an answer

`POST /right_answers/` (answer-service) loads the answer, fetches its question from question-service, and returns `403` unless the caller is the question's `author_id`. It then locks the question's `answers` rows with `SELECT ... FOR UPDATE` to serialize concurrent accepts, returns `400` if the answer is already accepted, deletes any previous accepted answer for the question, and inserts the new row. Accepting another answer therefore moves the mark.

### Delete cleanup

Deletes commit locally first, then schedule cleanup of dependent data in other services as a FastAPI `BackgroundTasks` task:

| Trigger | Caller | Calls |
|---|---|---|
| `DELETE /questions/{id}` | question-service `clients/cleanup_client.py` | `DELETE {answer_service}/answers/cleanup/by_question/{id}`, then `DELETE {interaction_service}/cleanup/questions/{id}` |
| `DELETE /answers/{id}` | answer-service `clients/interaction_client.py` | `DELETE {interaction_service}/cleanup/answers?ids={id}` |
| `DELETE /answers/cleanup/by_question/{id}` (when it removed answers) | answer-service `clients/interaction_client.py` | `DELETE {interaction_service}/cleanup/answers?ids=...` for the removed answer IDs |

Deleting an answer removes its `right_answers` row through the `ON DELETE CASCADE` foreign key.

**Cleanup endpoints take no token.** Instead, each one confirms that the parent is really gone by asking the owning service, and returns `409` if it still exists, so a caller can only remove orphaned data. If the owning service cannot be reached, the endpoint returns `503`/`502` and deletes nothing.

**Cleanup is best effort.** A failed cleanup call is logged as a warning and is not retried; it never fails the original delete. Orphaned rows can therefore remain if a service is down when a delete happens.

## API surface

Request and response bodies are JSON unless stated otherwise. "Auth" means a Bearer JWT is required (`401` without a valid one). FastAPI returns `422` for request validation errors on every endpoint. List query params `limit` and `skip` are optional; `search` is a case-insensitive substring match, in which `%` and `_` are ordinary characters. "Newest first" means ordered by `created_at` descending. List parameters are repeated query keys (e.g. `?ids=1&ids=2`).

### user-service

| Method | Path | Auth | Request | Response | Status codes |
|---|---|---|---|---|---|
| POST | `/login` | no | form: `username` (email), `password` | `Token` | 200; 404 user does not exist; 401 invalid credentials |
| POST | `/register` | no | `{name, email, password}` | `Token` | 201; 409 email already registered; 422 if the name is blank or over 60 characters, or the password has fewer than 8 |
| GET | `/users/` | no | query `limit`, `skip`, `search` (name) | `UserPublic[]`, newest first | 200 |
| GET | `/users/count` | no | query `search` (name) | integer | 200 |
| GET | `/users/me` | yes | | `UserOut` of the caller | 200 |
| GET | `/users/info_by_user_ids` | no | query `user_ids` | `UserInfo[]` | 200 (empty list for no IDs) |
| GET | `/users/{id}` | no | | `UserPublic` | 200; 404 |
| PUT | `/users/` | yes | `UserUpdate` (all fields optional) | `UserOut` | 200; 404; 422 if `name` is sent blank or a limit below is broken |
| PUT | `/users/email` | yes | `{email, password}` | `UserOut` | 200; 404; 403 wrong current password; 409 email already registered |
| PUT | `/users/password` | yes | `{old_password, password}` | `UserOut` | 200; 404; 403 wrong `old_password`; 422 if the new one has fewer than 8 characters |

- `Token`: `{access_token, token_type: "bearer"}`.
- Limits: `name`, `location`, `position`, `x` and `github` 60 characters, `about_me` 1,000, `website` 200. `website` must be an http(s) address. Surrounding spaces are removed. Older rows may be longer.
- `UserPublic`: `{id, name, location, position, about_me, website, x, github, created_at, updated_at}`.
- `UserOut`: `UserPublic` plus `email`. Only endpoints that act on the caller return it, so emails are never public. No endpoint returns the password.
- `UserInfo`: `{id, name, created_at}`.
- `UserUpdate`: `{name, location, position, about_me, website, x, github}`; only fields present in the request are written, and `name`, if present, is stripped and must not be blank.

### question-service

| Method | Path | Auth | Request | Response | Status codes |
|---|---|---|---|---|---|
| GET | `/questions/` | no | query `limit`, `skip`, `search` (title) | `Question[]`, newest first | 200 |
| GET | `/questions/count` | no | query `search` (title) | integer | 200 |
| GET | `/questions/by_ids` | no | query `ids` | `Question[]` | 200; 400 if `ids` empty |
| GET | `/questions/unanswered` | no | query `limit`, `skip`, `search` | `Question[]` without answers, newest first | 200; 503 answer-service unreachable; 502 answer-service error |
| GET | `/questions/unanswered/count` | no | query `search` | integer | 200; 503 and 502 as above |
| GET | `/questions/tagged/{tag_id}` | no | query `limit`, `skip` | `Question[]` whose `tags` contain `tag_id`, newest first | 200 |
| GET | `/questions/tagged/{tag_id}/count` | no | | integer | 200 |
| GET | `/questions/count_by_author_ids` | no | query `author_ids` | `{author_id: count}` for every requested ID | 200; 400 if empty |
| GET | `/questions/author/{author_id}` | no | | `Question[]`, newest first | 200 |
| GET | `/questions/{id}` | no | | `Question` | 200; 404 |
| POST | `/questions/` | yes | `{title, body, tags: int[]}`: title 1 to 150 characters, body 1 to 30,000, 1 to 4 tags | `QuestionResponse` | 201; 422 outside the limits or if a tag doesn't exist |
| PUT | `/questions/{id}` | yes | Same as `POST` (full replace) | `QuestionResponse` | 200; 422 outside the limits or if a tag doesn't exist; 404; 403 not the author |
| DELETE | `/questions/{id}` | yes | | none | 204; 404; 403 not the author. Schedules delete cleanup |
| GET | `/tags/` | no | query `limit`, `skip`, `search` (name) | `Tag[]`, newest first | 200 |
| GET | `/tags/count` | no | query `search` (name) | integer | 200 |
| POST | `/tags/` | yes | `{name, description}`: name 1 to 35 characters, description 1 to 500 | `Tag` | 201; 422 outside the limits; 409 name taken, ignoring upper and lower case |
| GET | `/tags/{id}` | no | | `Tag` | 200; 404 |
| PUT | `/tags/{id}` | yes | `{description}`: 1 to 500 characters | `Tag` | 200; 422 outside the limits; 404; 403 not the owner |

- `Question`: `{id, title, body, author_id, tags: [{id, name, description}], created_at, updated_at}`.
- `QuestionResponse`: same, but `tags` is the raw `int[]`.
- `Tag`: `{id, name, description, user_id, created_at, updated_at}`.
- Both `/questions/unanswered` endpoints ask answer-service for `/answers/question_ids_list` on every request and leave those questions out (`clients/answer_client.py`).
- Tags cannot be deleted, and a tag's name cannot be changed.

### answer-service

| Method | Path | Auth | Request | Response | Status codes |
|---|---|---|---|---|---|
| GET | `/answers/` | no | query `question_id` (required), `limit`, `skip`, `search` (body) | `Answer[]`, newest first | 200; 400 if `question_id` missing |
| GET | `/answers/stats_by_question_ids` | no | query `question_ids` | `{question_id: {answers_count, has_right_answer}}` for every requested ID | 200; 400 if empty |
| GET | `/answers/question_ids_list` | no | | `int[]`: the ID of every question that has an answer, each once, in no particular order | 200 |
| GET | `/answers/by_ids` | no | query `ids` | `Answer[]` | 200; 400 if `ids` empty |
| GET | `/answers/count_by_author_ids` | no | query `author_ids` | `{author_id: count}` for every requested ID | 200; 400 if empty |
| GET | `/answers/author/{author_id}` | no | | `Answer[]`, newest first | 200 |
| GET | `/answers/{id}` | no | | `Answer` | 200; 404 |
| POST | `/answers/` | yes | `{body, question_id}`: body 1 to 30,000 characters | `Answer` | 201; 422 outside the limits; 404 question does not exist; 503/502 question-service unavailable |
| PUT | `/answers/{id}` | yes | `{body}` | `Answer` | 200; 422 outside the limits; 404; 403 not the author |
| DELETE | `/answers/{id}` | yes | | none | 204; 404; 403 not the author. Schedules interaction cleanup |
| DELETE | `/answers/cleanup/by_question/{question_id}` | no | | none | 204; 409 question still exists; 503/502. Deletes the question's answers and their accepted-answer rows |
| GET | `/right_answers/by_answer_ids` | no | query `answer_ids` | `RightAnswer[]` | 200; 400 if empty |
| GET | `/right_answers/by_user_id` | no | query `user_id` | `RightAnswer[]` accepted by that user | 200 |
| POST | `/right_answers/` | yes | `{answer_id}` | `RightAnswer` | 201; 404 answer or question not found; 403 not the question's author; 400 already accepted; 503/502 question-service unavailable |
| DELETE | `/right_answers/{id}` | yes | | none | 204; 404 unless the row exists and was accepted by the caller |

- `Answer`: `{id, body, question_id, author_id, created_at, updated_at}`.
- `RightAnswer`: `{id, answer_id, user_id, created_at, updated_at}`.

### interaction-service

| Method | Path | Auth | Request | Response | Status codes |
|---|---|---|---|---|---|
| GET | `/comments/` | no | query `entity`, `entity_ids`, `limit`, `skip` | `Comment[]`, newest first | 200; 400 if `entity` or `entity_ids` missing |
| GET | `/comments/entity_and_user_id` | no | query `entity`, `user_id` | `Comment[]` written by the user | 200 |
| GET | `/comments/{id}` | no | | `Comment` | 200; 404 |
| POST | `/comments/` | yes | `{body, entity, entity_id}`: body 1 to 1,000 characters | `Comment` | 201; 422 outside the limits; 404 parent does not exist; 503/502 |
| PUT | `/comments/{id}` | yes | `{body}` | `Comment` | 200; 422 outside the limits; 404; 403 not the author |
| DELETE | `/comments/{id}` | yes | | none | 204; 404; 403 not the author |
| POST | `/votes/` | yes | `{entity, entity_id, type}` | `Vote` | 201; 404 parent does not exist; 409 user already voted on it; 503/502 |
| PUT | `/votes/{id}` | yes | `{type}` | `Vote` | 200; 422 unknown type; 404 unless the vote exists and belongs to the caller |
| DELETE | `/votes/{id}` | yes | | none | 204; 404 unless the vote exists and belongs to the caller |
| GET | `/votes/stats_by_entity_ids` | no | query `entity`, `entity_ids` | `{entity: {entity_id: {upvotes_count, downvotes_count}}}`, zeros for IDs without votes | 200; 400 if `entity_ids` empty |
| GET | `/votes/entity_and_entity_ids_and_user_id` | no | query `entity`, `user_id`, `entity_ids` | `Vote[]` | 200; 400 if `entity_ids` empty |
| GET | `/votes/entity_and_user_id` | no | query `entity`, `user_id` | `Vote[]` | 200 |
| GET | `/bookmarks/stats_by_question_ids` | no | query `question_ids` | `{question_id: {bookmarks_count}}` for every requested ID | 200; 400 if empty |
| GET | `/bookmarks/question_and_user_id` | no | query `question_id`, `user_id` | `Bookmark` or `null` | 200 |
| GET | `/bookmarks/by_user_id` | no | query `user_id` | `Bookmark[]` | 200 |
| POST | `/bookmarks/` | yes | `{question_id}` | `Bookmark` | 201; 404 question does not exist; 409 already bookmarked; 503/502 |
| DELETE | `/bookmarks/{id}` | yes | | none | 204; 404 unless the bookmark exists and belongs to the caller |
| DELETE | `/cleanup/questions/{question_id}` | no | | none | 204; 409 question still exists; 503/502. Deletes the question's comments, votes and bookmarks |
| DELETE | `/cleanup/answers` | no | query `ids` | none | 204; 400 if `ids` empty; 409 if any answer still exists; 503/502. Deletes the answers' comments and votes |

- `entity` is `question` or `answer`; vote `type` is `up` or `down`.
- `Comment`: `{id, body, entity, entity_id, author_id, created_at, updated_at}`.
- `Vote`: `{id, entity, entity_id, type, user_id, created_at, updated_at}`.
- `Bookmark`: `{id, question_id, user_id, created_at, updated_at}`.
- Only a vote's `type` can be changed. Voting on something else means creating another vote.
- Duplicate votes, bookmarks and tag names are rejected with `409` by a pre-check and, under concurrency, by mapping the `IntegrityError` from the unique constraint or index to `409`.

## Frontend

**The frontend is the aggregator.** It has no database. Each page asks several backends and combines the results, using the batch endpoints above (e.g. a question page combines question-service data with answers, votes, bookmarks, comments and author names). Only the Next.js server calls the backends; browser code never sees their addresses or the JWT.

**HTTP client.** `lib/api/client.ts` makes every request, with a 5 s timeout. The other `lib/api/` modules wrap the endpoints. A failed request throws an `ApiError` with the HTTP status, or `null` when the service can't be reached. The frontend does not call `PUT /comments/{id}` or `GET /comments/{id}` (there is no comment editing), `GET /answers/{id}`, or `GET /answers/question_ids_list`, which question-service uses.

**Caching.** `apiGetShared()` caches an answer for every visitor, in one of three groups: `questions`, `tags` and `users` (public data only). An answer is refreshed after 60 s and dropped after 300 s; a failure is forgotten after about 2 s. A Server Action that changes one of these empties its group, so the change shows at once. Changes made outside the frontend can take a minute or more to show. Everything else, including anything fetched with a token, is asked for on every request. The cache is in memory, one per running frontend.

**Session.** Login and registration store the JWT in an `access_token` cookie: `httpOnly`, `SameSite=Lax`, `Secure` in production, expiring with the token. `lib/session.ts` checks the signature, expiry and issuer locally with `jose`. Logging out is a button that deletes the cookie. After login the visitor returns to the page in `?next=`, which must be a page of this site. `/login` and `/register` send someone who is already logged in straight there.

**Conventions.**
- Pages are Server Components. Parts that read from a backend or the cookie are inside `<Suspense>`, so they appear as soon as they are ready.
- Changes go through Server Actions in `lib/actions/`. Each checks the login and its input; the backend checks ownership again.
- If the main data of a page can't be loaded, the page says so. If only a detail is missing (votes, author names, ...), the rest is shown with a note.
- A page that needs a login redirects to `/login?next=...&required=1`. Editing someone else's question or tag shows a message instead of the form.
- Question and answer bodies are Markdown, shown only through `components/post-body.tsx`, which allows a fixed set of elements and no raw HTML or images. Comments and "about me" are plain text.
- Lists take `page` (from 1) and, where noted, `search` from the address. Question lists and the profile tabs show 5 per page; tags and users show 12. A question's own page shows all its answers and comments.

### Pages

| Path | Login | Behavior |
|---|---|---|
| `/` | no | Redirects to `/questions` |
| `/questions` | no | Question list with `search`; answer and vote stats and author names |
| `/questions/unanswered` | no | Questions that have no answers, with `search`; not cached, so an answer takes a question off the list at once |
| `/questions/{id}` | no | Question with tags, votes, bookmarks and comments; answers with votes, comments and accepted state, the accepted one first and then by score; the visitor's own votes and bookmark when logged in. Commenting, answering, voting, bookmarking, accepting, editing answers, and deleting questions, answers or comments happen here |
| `/questions/ask` | yes | Form with title, body and 1 to 4 tags; then opens the new question |
| `/questions/{id}/edit` | yes | Same form, author only |
| `/tags` | no | Tag list with `search` |
| `/tags/{id}` | no | Tag and its questions; edit link for the creator |
| `/tags/new` | yes | Form with name and description; a taken name is reported with a link to that tag |
| `/tags/{id}/edit` | yes | Description only, creator only |
| `/users` | no | User list with `search`; question and answer counts |
| `/users/{id}` | no | Profile with the user's latest questions and answers; edit link on your own |
| `/users/{id}/{tab}` | no | One activity tab, see below |
| `/profile/edit` | yes | Three forms: details, email (needs the current password) and password |
| `/register` | no | Form with name, email and password (at least 8 characters, typed twice); logs the user in |
| `/login` | no | Form with email and password; doesn't say which one is wrong |

**Profile activity tabs** (public). Most lists are loaded whole and cut into pages by the frontend:

| Tab | Content |
|---|---|
| `questions` | Questions the user asked |
| `answers` | Answers the user wrote, with question title and accepted state |
| `question-comments`, `answer-comments` | The user's comments on questions or answers, with the question title |
| `question-upvotes`, `question-downvotes` | Questions the user voted on, by vote type |
| `answer-upvotes`, `answer-downvotes` | Answers the user voted on, by vote type |
| `bookmarks` | Questions the user bookmarked |
| `right-answers` | Answers the user accepted on their own questions |

**JSON endpoint.** `GET /api/tags?search=` returns up to 20 matching tags (`id`, `name`, `description`) for the tag picker, best matches first; `502 {"error": ...}` when question-service fails.

## Configuration

The backends use pydantic-settings, so each setting is read from the environment variable of the same name in upper case, or from `.env` relative to the working directory. The frontend reads environment variables on its server, and Next.js also loads `frontend-ui/.env.local`. Docker Compose supplies `.env.dev` per service. Env files are not committed, except `frontend-ui/.env.example`.

| Setting | Services | Default |
|---|---|---|
| `DATABASE_HOSTNAME`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` | all four backends | required |
| `DATABASE_SSLMODE` | all four backends | `require` |
| `JWT_PRIVATE_KEY` | user-service | required |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | user-service | required |
| `JWT_PUBLIC_KEY` | question-, answer-, interaction-service, frontend-ui | required |
| `USER_SERVICE_BASE_URL` | question-, answer-, interaction-service, frontend-ui | `http://127.0.0.1:8001` |
| `QUESTION_SERVICE_BASE_URL` | answer-, interaction-service, frontend-ui | `http://127.0.0.1:8000` |
| `ANSWER_SERVICE_BASE_URL` | question-, interaction-service, frontend-ui | `http://127.0.0.1:8002` |
| `INTERACTION_SERVICE_BASE_URL` | question-, answer-service, frontend-ui | `http://127.0.0.1:8003` |
| `DISPLAY_TIMEZONE` | frontend-ui | `Asia/Bangkok` |

The app database URL is `postgresql://...?sslmode={DATABASE_SSLMODE}`, with `&channel_binding=require` added when the mode is `require`. Each `alembic/env.py` builds a `postgresql+psycopg2://` URL from the same settings (without the SSL parameters) and uses `app.models.Base.metadata` for autogenerate.

## Deployment and CI

**Containers.** Every backend's `Dockerfile` uses `python:3.12-slim`, installs `requirements.txt`, and runs `uvicorn app.main:app --host 0.0.0.0 --port 8000` as the user `app` (ID 1000), not root. `frontend-ui/Dockerfile` uses `node:22-slim` and has two targets: `dev` runs `next dev`; the default one holds only Next.js's standalone output and runs `node server.js` on port 3000 as a non-root user. Every service's `.dockerignore` keeps env files out of its image, so settings are given when the container starts.

**Dev stack.** `docker-compose-dev.yml` runs the five services, publishing the backends' container port 8000 as host ports 8000 (question), 8001 (user), 8002 (answer) and 8003 (interaction), and the frontend on 3000. Each service mounts its source directory as a volume, reloads on changes (the frontend keeps `node_modules` and `.next` in volumes of its own), loads its `.env.dev`, and uses `restart: unless-stopped`. Compose does not run PostgreSQL; the databases are external. Inside Compose, base URLs must point at container names on port 8000.

**Local run.** `./dev.sh` starts the four backends with `--reload` on ports 8000 to 8003, each from its own directory with its own `venv/` and `.env`, and `npm run dev` in `frontend-ui` on port 3000, prefixing log lines with the service name. Services without a `venv/` or `node_modules/` are skipped; Ctrl-C stops all of them.

**Migrations.** Alembic, per backend, run from the service directory (`alembic upgrade head`). The apps do not create tables on startup.

**CI.** `.github/workflows/ci.yml` runs on pushes and pull requests to `main`, with one job per service that runs `docker build`. The frontend's build also checks its types. There is no test suite.
