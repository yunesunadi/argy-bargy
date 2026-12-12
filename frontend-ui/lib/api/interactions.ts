import "server-only";
import { apiGet } from "./client";

export type Entity = "question" | "answer";
export type VoteStats = { upvotes_count: number; downvotes_count: number };

export async function getVoteStats(entity: Entity, ids: number[]) {
  const stats = await apiGet<Partial<Record<Entity, Record<number, VoteStats>>>>(
    "interaction-service",
    "/votes/stats_by_entity_ids",
    { entity, entity_ids: ids },
  );
  return stats[entity] ?? {};
}
