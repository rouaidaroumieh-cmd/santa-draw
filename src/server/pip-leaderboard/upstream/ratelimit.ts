export class RateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>();
  private lastSweep = 0;

  constructor(
    private buckets: Record<string, { limit: number; windowMs: number }>,
    private now: () => number = () => Date.now(),
  ) {}

  take(bucket: string, ip: string): number {
    const cfg = this.buckets[bucket];
    if (!cfg) return 0;
    const t = this.now();
    if (t - this.lastSweep > 60_000) this.sweep(t);
    const key = `${bucket}:${ip}`;
    let h = this.hits.get(key);
    if (!h || h.resetAt <= t) {
      h = { count: 0, resetAt: t + cfg.windowMs };
      this.hits.set(key, h);
    }
    if (h.count >= cfg.limit) return Math.max(1, Math.ceil((h.resetAt - t) / 1000));
    h.count++;
    return 0;
  }

  private sweep(t: number) {
    this.lastSweep = t;
    for (const [k, h] of this.hits) if (h.resetAt <= t) this.hits.delete(k);
  }
}