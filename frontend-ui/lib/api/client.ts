import "server-only"; // the build fails if browser code ever imports this file
import { cacheLife, cacheTag } from "next/cache";
import { unstable_rethrow } from "next/navigation";

const services = {
  "question-service":
    process.env.QUESTION_SERVICE_BASE_URL ?? "http://127.0.0.1:8000",
  "user-service": process.env.USER_SERVICE_BASE_URL ?? "http://127.0.0.1:8001",
  "answer-service":
    process.env.ANSWER_SERVICE_BASE_URL ?? "http://127.0.0.1:8002",
  "interaction-service":
    process.env.INTERACTION_SERVICE_BASE_URL ?? "http://127.0.0.1:8003",
};

export type Service = keyof typeof services;

type Param = string | number | undefined;
type Params = Record<string, Param | Param[]>;

const TIMEOUT_MS = 5000;

/** A backend call that failed. `status` is null when the service never replied. */
export class ApiError extends Error {
  constructor(
    readonly service: Service,
    readonly status: number | null,
    readonly detail: string,
  ) {
    super(`${service}: ${detail}`);
    this.name = "ApiError";
  }
}

function buildUrl(service: Service, path: string, params: Params) {
  const url = new URL(services[service].replace(/\/+$/, "") + path);
  for (const [name, value] of Object.entries(params)) {
    // Lists become repeated keys (?ids=1&ids=2), which is what FastAPI expects.
    for (const item of [value].flat()) {
      if (item !== undefined) url.searchParams.append(name, String(item));
    }
  }
  return url;
}

async function request<T>(
  service: Service,
  path: string,
  params: Params,
  init: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(buildUrl(service, path, params), {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    // During a build Next.js stops requests that must wait for a visitor.
    // That isn't a backend failure, so hand it back to Next.js.
    unstable_rethrow(error);
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new ApiError(service, null, timedOut ? "timed out" : "unreachable");
  }

  if (!response.ok) {
    throw new ApiError(service, response.status, `replied ${response.status}`);
  }

  // 204 means "done, nothing to send back", which is how deletes answer.
  return response.status === 204 ? (undefined as T) : response.json();
}

/** Pass the token from getSession() when the endpoint needs a logged-in user. */
export function apiGet<T>(
  service: Service,
  path: string,
  params: Params = {},
  token?: string,
) {
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return request<T>(service, path, params, { headers });
}

/**
 * Groups of cached answers, and who they come from. A Server Action that changes
 * one passes its name to changeAndRefresh(), which empties the whole group.
 */
const sharedData = {
  questions: "question-service",
  tags: "question-service",
  users: "user-service",
} as const;

export type SharedData = keyof typeof sharedData;

/**
 * Like apiGet, but remembers the answer for every visitor. Only for data that
 * everyone may see: there is no token on purpose.
 */
export async function apiGetShared<T>(
  group: SharedData,
  path: string,
  params: Params = {},
): Promise<T> {
  const result = await load(group, path, params);
  if ("problem" in result) {
    throw new ApiError(sharedData[group], result.status, result.problem);
  }
  return result.data as T;
}

type Loaded = { data: unknown } | { status: number | null; problem: string };

async function load(
  group: SharedData,
  path: string,
  params: Params,
): Promise<Loaded> {
  "use cache"; // the arguments together are the key
  cacheTag(group);
  try {
    const data = await request<unknown>(sharedData[group], path, params, {});
    // Seconds. Our own changes empty the cache at once; this is for changes
    // made elsewhere, such as directly through a backend.
    cacheLife({ stale: 30, revalidate: 60, expire: 300 });
    return { data };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    // An error would lose its status on the way out of the cache, so it leaves
    // as a normal value. Forget it quickly: the service may be back soon.
    cacheLife({ stale: 0, revalidate: 1, expire: 2 });
    return { status: error.status, problem: error.detail };
  }
}

/**
 * Sends JSON, or a form when the body is a URLSearchParams. Pass the token from
 * getSession() when the endpoint needs a logged-in user.
 */
export function apiPost<T>(
  service: Service,
  path: string,
  body: URLSearchParams | object,
  token?: string,
) {
  return send<T>("POST", service, path, body, token);
}

export function apiPut<T>(
  service: Service,
  path: string,
  body: object,
  token: string,
) {
  return send<T>("PUT", service, path, body, token);
}

export function apiDelete(service: Service, path: string, token: string) {
  return send<void>("DELETE", service, path, undefined, token);
}

function send<T>(
  method: "POST" | "PUT" | "DELETE",
  service: Service,
  path: string,
  body?: URLSearchParams | object,
  token?: string,
) {
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  // fetch sets the right Content-Type for URLSearchParams by itself.
  const isForm = body instanceof URLSearchParams;
  if (body && !isForm) headers.set("Content-Type", "application/json");

  return request<T>(service, path, {}, {
    method,
    headers,
    body: isForm ? body : body && JSON.stringify(body),
  });
}
