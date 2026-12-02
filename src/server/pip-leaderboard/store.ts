import { and, asc, desc, eq, gt, lt, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { pipLeaderboardRuns, pipLeaderboardUsedTokens } from "@/db/schema";

const FINISHED_LEVELS = 3;

export type PipRun = {
  id: number;
  initials: string;
  score: number;
  totalMs: number;
  splits: Record<string, number>;
  category: string;
  levels: number;
  timeVerified: boolean;
  at: string;
};

export type PipRunEntry = Omit<PipRun, "id"> & { ipHash?: string };

function timeEligible(r: PipRun): boolean {
  return r.levels >= FINISHED_LEVELS && r.timeVerified;
}

function categoryFilter(cat: "any" | "full") {
  return cat === "full" ? eq(pipLeaderboardRuns.category, "full") : sql`true`;
}

export const pipLeaderboardStore = {
  kind: "postgres" as const,

  async addRun(entry: PipRunEntry, rid: string, expiresAt: number): Promise<{ id: number } | null> {
    const db = getDb();
    const now = Date.now();
    return db.transaction(async (tx) => {
      await tx.delete(pipLeaderboardUsedTokens).where(lt(pipLeaderboardUsedTokens.expiresAt, now));
      const tok = await tx
        .insert(pipLeaderboardUsedTokens)
        .values({ rid, expiresAt })
        .onConflictDoNothing()
        .returning({ rid: pipLeaderboardUsedTokens.rid });
      if (tok.length === 0) return null;
      const row = await tx
        .insert(pipLeaderboardRuns)
        .values({
          initials: entry.initials,
          score: entry.score,
          totalMs: entry.totalMs,
          splits: entry.splits,
          category: entry.category,
          levels: entry.levels,
          timeVerified: entry.timeVerified,
          at: entry.at,
          ipHash: entry.ipHash ?? null,
        })
        .returning({ id: pipLeaderboardRuns.id });
      return { id: row[0]!.id };
    });
  },

  async topScores(cat: "any" | "full", limit: number): Promise<PipRun[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(pipLeaderboardRuns)
      .where(categoryFilter(cat))
      .orderBy(desc(pipLeaderboardRuns.score), asc(pipLeaderboardRuns.totalMs), asc(pipLeaderboardRuns.id))
      .limit(limit);
    return rows.map(rowToRun);
  },

  async topTimes(cat: "any" | "full", limit: number): Promise<PipRun[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(pipLeaderboardRuns)
      .where(
        and(
          categoryFilter(cat),
          sql`${pipLeaderboardRuns.levels} >= ${FINISHED_LEVELS}`,
          eq(pipLeaderboardRuns.timeVerified, true),
        ),
      )
      .orderBy(asc(pipLeaderboardRuns.totalMs), desc(pipLeaderboardRuns.score), asc(pipLeaderboardRuns.id))
      .limit(limit);
    return rows.map(rowToRun);
  },

  async bestTime(cat: "any" | "full"): Promise<PipRun | null> {
    const list = await this.topTimes(cat, 1);
    return list[0] ?? null;
  },

  async ranks(id: number): Promise<{
    scores: Partial<Record<"any" | "full", number>>;
    times: Partial<Record<"any" | "full", number>> | null;
  } | null> {
    const db = getDb();
    const raw = await db.select().from(pipLeaderboardRuns).where(eq(pipLeaderboardRuns.id, id)).limit(1);
    if (!raw[0]) return null;
    const r = rowToRun(raw[0]);
    const cats: ("any" | "full")[] = r.category === "full" ? ["any", "full"] : ["any"];
    const scores: Partial<Record<"any" | "full", number>> = {};
    const times: Partial<Record<"any" | "full", number>> = {};
    for (const c of cats) {
      scores[c] = await scoreRank(db, c, r);
      if (timeEligible(r)) times[c] = await timeRank(db, c, r);
    }
    return { scores, times: timeEligible(r) ? times : null };
  },

  async removeRun(id: number): Promise<boolean> {
    const db = getDb();
    const res = await db.delete(pipLeaderboardRuns).where(eq(pipLeaderboardRuns.id, id)).returning({ id: pipLeaderboardRuns.id });
    return res.length > 0;
  },
};

function rowToRun(row: typeof pipLeaderboardRuns.$inferSelect): PipRun {
  return {
    id: row.id,
    initials: row.initials,
    score: row.score,
    totalMs: row.totalMs,
    splits: row.splits,
    category: row.category,
    levels: row.levels,
    timeVerified: row.timeVerified,
    at: row.at,
  };
}

async function scoreRank(
  db: ReturnType<typeof getDb>,
  cat: "any" | "full",
  r: PipRun,
): Promise<number> {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(pipLeaderboardRuns)
    .where(
      and(
        categoryFilter(cat),
        or(
          gt(pipLeaderboardRuns.score, r.score),
          and(
            eq(pipLeaderboardRuns.score, r.score),
            or(
              lt(pipLeaderboardRuns.totalMs, r.totalMs),
              and(eq(pipLeaderboardRuns.totalMs, r.totalMs), lt(pipLeaderboardRuns.id, r.id)),
            ),
          ),
        ),
      ),
    );
  return count + 1;
}

async function timeRank(
  db: ReturnType<typeof getDb>,
  cat: "any" | "full",
  r: PipRun,
): Promise<number> {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(pipLeaderboardRuns)
    .where(
      and(
        categoryFilter(cat),
        sql`${pipLeaderboardRuns.levels} >= ${FINISHED_LEVELS}`,
        eq(pipLeaderboardRuns.timeVerified, true),
        or(
          lt(pipLeaderboardRuns.totalMs, r.totalMs),
          and(
            eq(pipLeaderboardRuns.totalMs, r.totalMs),
            or(
              gt(pipLeaderboardRuns.score, r.score),
              and(eq(pipLeaderboardRuns.score, r.score), lt(pipLeaderboardRuns.id, r.id)),
            ),
          ),
        ),
      ),
    );
  return count + 1;
}