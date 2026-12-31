import { RateLimitError } from "@/lib/errors";

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

// shortcut: in-memory sliding window per process; replace with Redis/Upstash when running multi-region serverless
export function assertRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): void {
  const now = Date.now();
  const cutoff = now - windowMs;
  const bucket = buckets.get(key) ?? { timestamps: [] };
  const recent = bucket.timestamps.filter((ts) => ts > cutoff);

  if (recent.length >= maxRequests) {
    buckets.set(key, { timestamps: recent });
    throw new RateLimitError();
  }

  recent.push(now);
  buckets.set(key, { timestamps: recent });
}
