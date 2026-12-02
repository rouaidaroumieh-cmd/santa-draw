import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const b64 = (buf: Buffer) => buf.toString("base64url");

function mac(secret: string, data: string): Buffer {
  return createHmac("sha256", secret).update(data).digest();
}

export function signToken(secret: string, now = Date.now()) {
  const payload = { v: 1 as const, rid: b64(randomBytes(12)), iat: now };
  const body = b64(Buffer.from(JSON.stringify(payload)));
  return { token: `${body}.${b64(mac(secret, body))}`, ...payload };
}

export function verifyToken(secret: string, token: unknown): { rid: string; iat: number } | null {
  if (typeof token !== "string" || token.length > 256) return null;
  const parts = token.split(".");
  const body = parts[0];
  const sig = parts[1];
  if (!body || !sig || parts.length !== 2) return null;
  const want = mac(secret, body);
  let got: Buffer;
  try {
    got = Buffer.from(sig, "base64url");
  } catch {
    return null;
  }
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { v?: number; rid?: string; iat?: number };
    if (p.v !== 1 || typeof p.rid !== "string" || !Number.isFinite(p.iat)) return null;
    return { rid: p.rid, iat: p.iat! };
  } catch {
    return null;
  }
}