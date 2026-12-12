import type { NextRequest } from "next/server";
import { ApiError } from "@/lib/api/client";
import { getTags } from "@/lib/api/questions";

const MAX_RESULTS = 20;

/**
 * GET /api/tags?search=py, for the tag picker. The browser asks our own server,
 * which asks question-service, so the backend's address stays private.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const search = (params.get("search") ?? "").trim().slice(0, 100);

  try {
    const tags = await getTags(search);
    // Best matches first, so typing a tag's full name always finds it.
    const rank = (name: string) => {
      if (name.toLowerCase() === search.toLowerCase()) return 0;
      return name.toLowerCase().startsWith(search.toLowerCase()) ? 1 : 2;
    };
    tags.sort(
      (a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name),
    );
    return Response.json(
      tags
        .slice(0, MAX_RESULTS)
        .map(({ id, name, description }) => ({ id, name, description })),
    );
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(error.message);
    return Response.json({ error: "Tags can't be loaded." }, { status: 502 });
  }
}
