import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { participantNotes } from "@/db/schema";
import { isFunLabName } from "@/lib/fun-lab-roster";
import { ROW_ID, type Outcome } from "./campaign";

const MAX_MESSAGE = 280;

export type ParticipantNote = {
  subjectId: string;
  authorName: string;
  message: string;
  updatedAt: string;
};

function fail(error: string, status = 400): Outcome<{ note: ParticipantNote }> {
  return { ok: false, error, status };
}

/** Subject ids that have at least one colleague note (for list highlighting). */
export async function subjectIdsWithNotes(): Promise<string[]> {
  try {
    const rows = await getDb()
      .select({ subjectId: participantNotes.subjectId })
      .from(participantNotes)
      .where(eq(participantNotes.campaignId, ROW_ID));
    return [...new Set(rows.map((r) => r.subjectId))];
  } catch (err) {
    console.error("[participant-notes] table unavailable — run npm run db:push", err);
    return [];
  }
}

export async function notesForSubject(subjectId: string): Promise<ParticipantNote[]> {
  try {
    const rows = await getDb()
      .select()
      .from(participantNotes)
      .where(and(eq(participantNotes.campaignId, ROW_ID), eq(participantNotes.subjectId, subjectId)));
    return rows
      .map((row) => ({
        subjectId: row.subjectId,
        authorName: row.authorName,
        message: row.message,
        updatedAt: row.updatedAt.toISOString(),
      }))
      .sort((a, b) => a.authorName.localeCompare(b.authorName));
  } catch (err) {
    console.error("[participant-notes] table unavailable — run npm run db:push", err);
    return [];
  }
}

export async function upsertParticipantNote(
  authorName: string,
  subjectId: string,
  message: string,
): Promise<Outcome<{ note: ParticipantNote }>> {
  if (!isFunLabName(authorName)) return fail("Unknown participant name.", 400);
  const trimmed = typeof message === "string" ? message.trim() : "";
  if (trimmed.length < 2) return fail("Please write at least a short note.", 400);
  if (trimmed.length > MAX_MESSAGE) {
    return fail(`Please keep the note under ${MAX_MESSAGE} characters.`, 400);
  }
  const cleanSubject = typeof subjectId === "string" ? subjectId.trim() : "";
  if (!cleanSubject) return fail("Please choose a colleague first.", 400);

  try {
    const db = getDb();
    const now = new Date();
    await db
      .insert(participantNotes)
      .values({
        campaignId: ROW_ID,
        subjectId: cleanSubject,
        authorName,
        message: trimmed,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [participantNotes.campaignId, participantNotes.subjectId, participantNotes.authorName],
        set: { message: trimmed, updatedAt: now },
      });

    return {
      ok: true,
      note: {
        subjectId: cleanSubject,
        authorName,
        message: trimmed,
        updatedAt: now.toISOString(),
      },
    };
  } catch (err) {
    console.error("[participant-notes] save failed", err);
    return fail("Could not save the note. Is the database up to date?", 503);
  }
}

export async function allParticipantNotes(): Promise<ParticipantNote[]> {
  try {
    const rows = await getDb().select().from(participantNotes).where(eq(participantNotes.campaignId, ROW_ID));
    return rows
      .map((row) => ({
        subjectId: row.subjectId,
        authorName: row.authorName,
        message: row.message,
        updatedAt: row.updatedAt.toISOString(),
      }))
      .sort((a, b) =>
        a.subjectId.localeCompare(b.subjectId) || a.authorName.localeCompare(b.authorName),
      );
  } catch (err) {
    console.error("[participant-notes] list failed", err);
    return [];
  }
}

export async function deleteParticipantNote(subjectId: unknown, authorName: unknown): Promise<Outcome> {
  const cleanSubject = typeof subjectId === "string" ? subjectId.trim() : "";
  const cleanAuthor = typeof authorName === "string" ? authorName.trim() : "";
  if (!cleanSubject || !cleanAuthor) {
    return { ok: false, error: "Please provide the colleague and author.", status: 400 };
  }

  try {
    const rows = await getDb()
      .delete(participantNotes)
      .where(
        and(
          eq(participantNotes.campaignId, ROW_ID),
          eq(participantNotes.subjectId, cleanSubject),
          eq(participantNotes.authorName, cleanAuthor),
        ),
      )
      .returning({ subjectId: participantNotes.subjectId });
    return rows.length > 0 ? { ok: true } : { ok: false, error: "Note not found.", status: 404 };
  } catch (err) {
    console.error("[participant-notes] delete failed", err);
    return { ok: false, error: "Could not remove the note.", status: 503 };
  }
}