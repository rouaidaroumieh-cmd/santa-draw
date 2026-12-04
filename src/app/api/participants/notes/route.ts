import { getFunLabSessionName } from "@/server/fun-lab-auth";
import { notesForSubject, subjectIdsWithNotes, upsertParticipantNote } from "@/server/participant-notes";
import { errorResponse, handle, json, readJsonBody } from "@/server/http";

export const dynamic = "force-dynamic";

export const GET = handle(async (request: Request) => {
  const subjectId = new URL(request.url).searchParams.get("subject")?.trim() ?? "";
  if (!subjectId) {
    const subjectIds = await subjectIdsWithNotes();
    return json({ ok: true, subjectIds });
  }
  const notes = await notesForSubject(subjectId);
  return json({ ok: true, notes });
});

export const POST = handle(async (request: Request) => {
  const author = await getFunLabSessionName();
  if (!author) return errorResponse("Please unlock Fun Lab with your name and PIN first.", 401);

  const body = await readJsonBody(request);
  if (!body) return errorResponse("Please send JSON.", 400);

  const subjectId = typeof body.subjectId === "string" ? body.subjectId : "";
  const message = typeof body.message === "string" ? body.message : "";
  const result = await upsertParticipantNote(author, subjectId, message);
  if (!result.ok) return errorResponse(result.error, result.status);

  const notes = await notesForSubject(subjectId);
  return json({ ok: true, note: result.note, notes });
});