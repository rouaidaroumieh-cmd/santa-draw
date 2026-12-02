import { createHmac, timingSafeEqual } from "node:crypto";
import { RateLimiter } from "./upstream/ratelimit";
import { DEFAULT_LIMITS } from "./upstream/validate";

export const PIP_LEADERBOARD_RATE_LIMITS = {
  read: { limit: 120, windowMs: 60_000 },
  start: { limit: 30, windowMs: 10 * 60_000 },
  submit: { limit: 10, windowMs: 10 * 60_000 },
} as const;

const globalPip = globalThis as typeof globalThis & {
  __pipLbLimiter?: RateLimiter;
};

export function pipTokenSecret(): string {
  const s =
    process.env.PIP_LEADERBOARD_TOKEN_SECRET?.trim() ||
    process.env.FUN_LAB_PIN_SECRET?.trim() ||
    process.env.ADMIN_PASSWORD?.trim() ||
    "";
  if (!s) throw new Error("PIP leaderboard: set PIP_LEADERBOARD_TOKEN_SECRET or ADMIN_PASSWORD");
  return s;
}

export function pipAdminToken(): string {
  return (process.env.PIP_LEADERBOARD_ADMIN_TOKEN?.trim() || process.env.ADMIN_PASSWORD?.trim() || "").trim();
}

export function pipLimits() {
  return { ...DEFAULT_LIMITS };
}

export function pipLimiter(): RateLimiter {
  if (!globalPip.__pipLbLimiter) {
    globalPip.__pipLbLimiter = new RateLimiter(PIP_LEADERBOARD_RATE_LIMITS);
  }
  return globalPip.__pipLbLimiter;
}

export function clientIp(request: Request): string {
  const trust =
    process.env.PIP_LEADERBOARD_TRUST_PROXY === "1" || process.env.VERCEL === "1" || process.env.TRUST_PROXY === "1";
  if (trust) {
    const xff = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (xff) return xff;
  }
  return "unknown";
}

export function ipHash(ip: string, secret: string): string {
  return createHmac("sha256", secret).update(`ip:${ip}`).digest("hex").slice(0, 16);
}

export function bearerMatchesAdmin(request: Request, adminToken: string): boolean {
  if (!adminToken) return false;
  const auth = request.headers.get("authorization") ?? "";
  const want = `Bearer ${adminToken}`;
  const a = Buffer.from(auth);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}