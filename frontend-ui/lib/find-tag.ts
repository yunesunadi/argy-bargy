import "server-only";
import { cache } from "react";
import { getTag } from "./api/tags";
import { findById } from "./find-by-id";

/** The tag, or null when it doesn't exist. cache() shares one request. */
export const findTag = cache((idFromUrl: string) => findById(idFromUrl, getTag));
