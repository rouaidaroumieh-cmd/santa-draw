import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { wishReactions, wishes } from "@/db/schema";
import { isWishReactionEmoji, type WishReactionEmoji, type WishReactionGroup, WISH_REACTION_EMOJIS } from "@/lib/wishes";
import { listParticipantNames, ROW_ID, type Outcome } from "./campaign";

const MAX_AUTHOR = 40;
const MAX_MESSAGE = 200;
const MAX_LIST = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Wish {
  id: string;
  author: string;
  message: string;
  createdAt: string;
  reactions: WishReactionGroup[];
}

type WishRow = typeof wishes.$inferSelect;

function groupReactions(
  rows: { wishId: string; reactorName: string; emoji: string }[],
): Map<string, WishReactionGroup[]> {
  const byWish = new Map<string, Map<string, string[]>>();
  for (const row of rows) {
    if (!isWishReactionEmoji(row.emoji)) continue;
    let emojis = byWish.get(row.wishId);
    if (!emojis) {
      emojis = new Map();
      byWish.set(row.wishId, emojis);
    }
    const list = emojis.get(row.emoji) ?? [];
    list.push(row.reactorName);
    emojis.set(row.emoji, list);
  }
  const out = new Map<string, WishReactionGroup[]>();
  for (const [wishId, emojis] of byWish) {
    const groups: WishReactionGroup[] = [];
    for (const emoji of WISH_REACTION_EMOJIS) {
      const names = emojis.get(emoji);
      if (names?.length) groups.push({ emoji, names: [...names].sort((a, b) => a.localeCompare(b)) });
    }
    out.set(wishId, groups);
  }
  return out;
}

async function reactionsForWishes(wishIds: string[]): Promise<Map<string, WishReactionGroup[]>> {
  if (wishIds.length === 0) return new Map();
  try {
    const rows = await getDb()
      .select({
        wishId: wishReactions.wishId,
        reactorName: wishReactions.reactorName,
        emoji: wishReactions.emoji,
      })
      .from(wishReactions)
      .where(inArray(wishReactions.wishId, wishIds));
    return groupReactions(rows);
  } catch (err) {
    console.error("[wishes] reactions table unavailable — run npm run db:push on production", err);
    return new Map();
  }
}

function toWish(row: WishRow, reactions: WishReactionGroup[]): Wish {
  return {
    id: row.id,
    author: row.author,
    message: row.message,
    createdAt: row.createdAt.toISOString(),
    reactions,
  };
}

function fail(error: string, status = 400): { ok: false; error: string; status: number } {
  return { ok: false, error, status };
}

export async function approvedWishes(): Promise<Wish[]> {
  const rows = await getDb()
    .select()
    .from(wishes)
    .where(and(eq(wishes.campaignId, ROW_ID), eq(wishes.approved, true)))
    .orderBy(desc(wishes.createdAt))
    .limit(MAX_LIST);
  const reactionMap = await reactionsForWishes(rows.map((r) => r.id));
  return rows.map((row) => toWish(row, reactionMap.get(row.id) ?? []));
}

export async function toggleWishReaction(
  wishId: unknown,
  reactor: unknown,
  emoji: unknown,
): Promise<Outcome & { reactions?: WishReactionGroup[] }> {
  if (typeof wishId !== "string" || !UUID.test(wishId)) return fail("Unknown wish.", 404);
  if (typeof reactor !== "string" || typeof emoji !== "string") return fail("Please choose your name and a reaction.");
  const name = reactor.trim();
  if (!name) return fail("Please choose your name from the participant list.");
  if (!isWishReactionEmoji(emoji)) return fail("Pick one of the festive reactions.");

  const names = await listParticipantNames();
  const known = names.find((n) => n.trim().toLowerCase() === name.toLowerCase());
  if (!known) return fail("Please choose a name from the participant list.");

  const db = getDb();
  const wish = await db
    .select({ id: wishes.id })
    .from(wishes)
    .where(and(eq(wishes.id, wishId), eq(wishes.campaignId, ROW_ID), eq(wishes.approved, true)))
    .limit(1);
  if (!wish[0]) return fail("Unknown wish.", 404);

  const existing = await db
    .select({ wishId: wishReactions.wishId })
    .from(wishReactions)
    .where(
      and(
        eq(wishReactions.wishId, wishId),
        eq(wishReactions.reactorName, known),
        eq(wishReactions.emoji, emoji),
      ),
    )
    .limit(1);

  if (existing[0]) {
    await db
      .delete(wishReactions)
      .where(
        and(
          eq(wishReactions.wishId, wishId),
          eq(wishReactions.reactorName, known),
          eq(wishReactions.emoji, emoji),
        ),
      );
  } else {
    await db.insert(wishReactions).values({ wishId, reactorName: known, emoji: emoji as WishReactionEmoji });
  }

  const reactionMap = await reactionsForWishes([wishId]);
  return { ok: true, reactions: reactionMap.get(wishId) ?? [] };
}

export async function addWish(author: unknown, message: unknown): Promise<Outcome> {
  if (typeof author !== "string" || typeof message !== "string") return fail("Please write your name and a message.");
  const name = author.trim();
  const text = message.trim();
  if (!name) return fail("Please choose a name from the participant list.");
  if (name.length > MAX_AUTHOR) return fail(`Keep your name under ${MAX_AUTHOR} characters.`);
  const names = await listParticipantNames();
  const known = names.find((n) => n.trim().toLowerCase() === name.toLowerCase());
  if (!known) return fail("Please choose a name from the participant list.");
  if (!text) return fail("Please write a short message.");
  if (text.length > MAX_MESSAGE) return fail(`Keep your message under ${MAX_MESSAGE} characters.`);

  await getDb().insert(wishes).values({ campaignId: ROW_ID, author: known, message: text, approved: true });
  return { ok: true };
}

export async function deleteWish(id: unknown): Promise<Outcome> {
  if (typeof id !== "string" || !UUID.test(id)) return fail("Unknown wish.", 404);
  const rows = await getDb()
    .delete(wishes)
    .where(and(eq(wishes.id, id), eq(wishes.campaignId, ROW_ID)))
    .returning({ id: wishes.id });
  return rows.length > 0 ? { ok: true } : fail("Unknown wish.", 404);
}
