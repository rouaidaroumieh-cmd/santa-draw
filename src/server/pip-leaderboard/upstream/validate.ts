import { checkInitials } from "./initials";
import { LEVEL_IDS, LEVEL_RULES, maxRunScore, minSplitMs } from "./rules";
import { verifyToken } from "./token";

export const DEFAULT_LIMITS = {
  skewMs: 5000,
  idleAllowanceMs: 30 * 60 * 1000,
  tokenMaxAgeMs: 48 * 3600 * 1000,
  maxRunMs: 6 * 3600 * 1000,
};

type Fail = { ok: false; code: string; error: string; field?: string; status: number };
type SubmitBody = {
  initials?: unknown;
  category?: unknown;
  score?: unknown;
  totalMs?: unknown;
  splits?: unknown;
  token?: unknown;
  tokenAtMs?: unknown;
};

const fail = (code: string, error: string, field?: string, status = 400): Fail => ({
  ok: false,
  code,
  error,
  field,
  status,
});

export type PipSubmissionOk = {
  ok: true;
  rid: string;
  expiresAt: number;
  entry: {
    initials: string;
    score: number;
    totalMs: number;
    splits: Record<string, number>;
    category: string;
    levels: number;
    timeVerified: boolean;
    at: string;
  };
};

export function checkSubmission(
  e: unknown,
  { secret, now = Date.now(), limits = DEFAULT_LIMITS }: { secret: string; now?: number; limits?: typeof DEFAULT_LIMITS },
): PipSubmissionOk | Fail {
  if (!e || typeof e !== "object" || Array.isArray(e)) return fail("bad_body", "Request body must be a JSON object.");
  const body = e as SubmitBody;
  const initialsErr = checkInitials(body.initials);
  if (initialsErr) return fail("initials", initialsErr, "initials");
  if (body.category !== "any" && body.category !== "full") {
    return fail("category", 'Category must be "any" or "full".', "category");
  }
  const category = body.category;
  if (!Number.isInteger(body.score) || (body.score as number) < 0) {
    return fail("score", "Score must be a whole number of at least 0.", "score");
  }
  const score = body.score as number;
  if (!Number.isInteger(body.totalMs) || (body.totalMs as number) <= 0 || (body.totalMs as number) > limits.maxRunMs) {
    return fail("time", "Total time is out of range.", "totalMs");
  }
  const totalMs = body.totalMs as number;
  if (!body.splits || typeof body.splits !== "object" || Array.isArray(body.splits)) {
    return fail("splits", "Splits are missing.", "splits");
  }
  const splitsIn = body.splits as Record<string, number>;
  const keys = Object.keys(splitsIn);
  if (keys.length === 0 || keys.length > LEVEL_IDS.length || keys.some((k) => !LEVEL_RULES[k])) {
    return fail("splits", "Splits must be for levels 1 to 3.", "splits");
  }
  for (let i = 0; i < keys.length; i++) {
    if (!(LEVEL_IDS[i]! in splitsIn)) return fail("splits", "Splits must start at level 1 with none skipped.", "splits");
  }
  let sum = 0;
  for (const k of keys) {
    const v = splitsIn[k];
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) {
      return fail("splits", `Split for level ${k} is not a time.`, "splits");
    }
    if (v < minSplitMs(k)) {
      return fail("split_too_fast", `Level ${k} in ${(v / 1000).toFixed(1)} s is faster than the elves think possible.`, "splits");
    }
    sum += v;
  }
  if (Math.abs(sum - totalMs) > 1000) return fail("splits_sum", "Splits do not add up to the total time.", "splits");
  if (category === "full" && keys.length !== LEVEL_IDS.length) {
    return fail("category", "100% runs must finish every level.", "category");
  }
  const ceiling = maxRunScore(splitsIn);
  if (score > ceiling) return fail("score_ceiling", `Score is above the most these levels can give (${ceiling}).`, "score");
  if (
    body.tokenAtMs !== undefined &&
    (!Number.isInteger(body.tokenAtMs) || (body.tokenAtMs as number) < 0 || (body.tokenAtMs as number) > totalMs)
  ) {
    return fail("bad_body", "tokenAtMs is out of range.", "tokenAtMs");
  }

  const tok = verifyToken(secret, body.token);
  if (!tok) return fail("token", "This run has no valid run token.", "token");
  const elapsed = now - tok.iat;
  if (elapsed < -limits.skewMs) return fail("token", "This run token is from the future.", "token");
  if (elapsed > limits.tokenMaxAgeMs) return fail("token_expired", "This run token has expired.", "token");
  const tokenAtMs = (body.tokenAtMs as number | undefined) ?? 0;
  const clocked = totalMs - tokenAtMs;
  if (clocked > elapsed + limits.skewMs) {
    return fail("time_vs_clock", "This run claims more play time than has really passed since it started.", "totalMs");
  }
  const timeVerified = tokenAtMs === 0 && elapsed - totalMs <= limits.idleAllowanceMs;
  const levels = Object.keys(splitsIn).length;
  const splits: Record<string, number> = {};
  for (const k of LEVEL_IDS) if (k in splitsIn) splits[k] = Math.round(splitsIn[k]!);
  return {
    ok: true,
    rid: tok.rid,
    expiresAt: tok.iat + limits.tokenMaxAgeMs,
    entry: {
      initials: body.initials as string,
      score,
      totalMs,
      splits,
      category,
      levels,
      timeVerified,
      at: new Date(now).toISOString(),
    },
  };
}