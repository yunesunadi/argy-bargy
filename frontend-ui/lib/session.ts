import "server-only";
import { errors, importSPKI, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { cache } from "react";
import { getAuthors } from "./api/users";
import { ApiError } from "./api/client";

const COOKIE = "access_token";
const ALGORITHM = "RS256";
const ISSUER = "argy-bargy-user-service";

export type Session = { userId: number; token: string };

/**
 * The logged-in user's ID and token, or null. The token is for calling the
 * backends: never pass it to a Client Component.
 *
 * cache() makes several components on one page share a single check.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const claims = await verifyToken(token);
  return claims && { userId: claims.userId, token };
});

/** Like getSession, plus the name. It is null if user-service can't tell us. */
export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;

  let name: string | null = null;
  try {
    const [user] = await getAuthors([session.userId]);
    name = user?.name ?? null;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
  }
  return { id: session.userId, name };
});

/** Logs the visitor in. Only works inside a Server Action. */
export async function createSession(token: string) {
  const claims = await verifyToken(token);
  if (!claims) {
    throw new Error("user-service sent a token that JWT_PUBLIC_KEY can't verify");
  }
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, // JavaScript in the browser can't read it
    secure: process.env.NODE_ENV === "production", // HTTPS only when live
    sameSite: "lax", // other sites can't submit forms as this user
    expires: claims.expires, // the cookie ends when the token does
    path: "/",
  });
}

export async function deleteSession() {
  (await cookies()).delete(COOKIE);
}

/** Null when the token is forged, expired or not from user-service. */
async function verifyToken(token: string) {
  const pem = process.env.JWT_PUBLIC_KEY;
  if (!pem) throw new Error("JWT_PUBLIC_KEY is missing from .env.local");
  const key = await importSPKI(pem.replaceAll("\\n", "\n"), ALGORITHM);

  try {
    const { payload } = await jwtVerify<{ user_id: unknown }>(token, key, {
      algorithms: [ALGORITHM],
      issuer: ISSUER,
      requiredClaims: ["exp"],
    });
    if (typeof payload.user_id !== "number" || !payload.exp) return null;
    return { userId: payload.user_id, expires: new Date(payload.exp * 1000) };
  } catch (error) {
    if (error instanceof errors.JOSEError) return null;
    throw error;
  }
}
