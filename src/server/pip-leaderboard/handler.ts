import { signToken } from "./upstream/token";
import { checkSubmission } from "./upstream/validate";
import {
  bearerMatchesAdmin,
  clientIp,
  ipHash,
  pipAdminToken,
  pipLimiter,
  pipLimits,
  pipTokenSecret,
} from "./config";
import { pipJson } from "./respond";
import { pipLeaderboardStore } from "./store";

const MAX_BODY = 4096;
const MAX_LIMIT = 50;

type Category = "any" | "full";

function categoryParam(url: URL): Category {
  return url.searchParams.get("category") === "full" ? "full" : "any";
}

function limitParam(url: URL): number {
  return Math.max(1, Math.min(MAX_LIMIT, Number(url.searchParams.get("limit")) || MAX_LIMIT));
}

function rateLimited(bucket: "read" | "start" | "submit", ip: string): Response | null {
  const wait = pipLimiter().take(bucket, ip);
  if (!wait) return null;
  return pipJson(
  {
    error: "Whoa, too fast! Give the elves a moment and try again.",
    code: "rate_limited",
  },
  429,
  { "retry-after": String(wait) },
  );
}

async function readJsonBody(request: Request): Promise<unknown> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.startsWith("application/json")) {
    throw Object.assign(new Error("Send JSON (content-type: application/json)."), { status: 415 });
  }
  const raw = await request.text();
  if (raw.length > MAX_BODY) {
    throw Object.assign(new Error("Request body too large."), { status: 413 });
  }
  try {
    return JSON.parse(raw || "null") as unknown;
  } catch {
    throw Object.assign(new Error("Invalid JSON."), { status: 400 });
  }
}

/** Maps pip game paths to a shared Response (same contract as pip-and-the-silent-night server). */
export async function handlePipLeaderboard(request: Request, pathname: string): Promise<Response | null> {
  try {
    const secret = pipTokenSecret();
    const url = new URL(request.url);
    const ip = clientIp(request);
    const now = Date.now();

    if (request.method === "GET" && pathname === "/api/scores") {
      const limited = rateLimited("read", ip);
      if (limited) return limited;
      const cat = categoryParam(url);
      const list = await pipLeaderboardStore.topScores(cat, limitParam(url));
      return pipJson(list.map((r, i) => ({ rank: i + 1, ...r })));
    }

    if (request.method === "GET" && pathname === "/api/times") {
      const limited = rateLimited("read", ip);
      if (limited) return limited;
      const cat = categoryParam(url);
      const list = await pipLeaderboardStore.topTimes(cat, limitParam(url));
      return pipJson(list.map((r, i) => ({ rank: i + 1, ...r })));
    }

    if (request.method === "POST" && pathname === "/api/runs/start") {
      const limited = rateLimited("start", ip);
      if (limited) return limited;
      const t = signToken(secret, now);
      const best = await pipLeaderboardStore.bestTime("any");
      return pipJson(
        {
          token: t.token,
          issuedAt: new Date(t.iat).toISOString(),
          best: best ? { initials: best.initials, totalMs: best.totalMs, splits: best.splits } : null,
        },
        201,
      );
    }

    if (request.method === "POST" && pathname === "/api/runs") {
      const limited = rateLimited("submit", ip);
      if (limited) return limited;
      const body = await readJsonBody(request);
      const r = checkSubmission(body, { secret, now, limits: pipLimits() });
      if (!r.ok) {
        return pipJson({ error: r.error, code: r.code, field: r.field }, r.status);
      }
      const { entry } = r;
      const added = await pipLeaderboardStore.addRun({ ...entry, ipHash: ipHash(ip, secret) }, r.rid, r.expiresAt);
      if (!added) {
        return pipJson(
          { error: "This run was already submitted.", code: "token_used", field: "token" },
          409,
        );
      }
      const ranks = await pipLeaderboardStore.ranks(added.id);
      return pipJson({ id: added.id, ...entry, ranks }, 201);
    }

    const del = pathname.match(/^\/api\/runs\/(\d+)$/);
    if (request.method === "DELETE" && del) {
      const admin = pipAdminToken();
      if (!bearerMatchesAdmin(request, admin)) {
        return pipJson({ error: "Forbidden.", code: "forbidden" }, 403);
      }
      const id = Number(del[1]);
      return (await pipLeaderboardStore.removeRun(id))
        ? pipJson({ ok: true })
        : pipJson({ error: "No such run.", code: "not_found" }, 404);
    }

    return null;
  } catch (err: unknown) {
    const status = err && typeof err === "object" && "status" in err ? Number((err as { status: number }).status) : 500;
    if (status === 500) console.error("[pip-leaderboard]", err);
    const message = err instanceof Error ? err.message : "Something went wrong on the server.";
    return pipJson(
      { error: status === 500 ? "Something went wrong on the server." : message, code: status === 500 ? "server_error" : "bad_request" },
      status,
    );
  }
}