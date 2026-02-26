import { NextRequest } from "next/server";

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = Number(process.env.RATE_LIMIT_PER_MINUTE ?? 5);

const ipBuckets = new Map<string, number[]>();

export function getClientIp(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }

  return request.headers.get("x-real-ip") ?? "unknown";
}

export function isRateLimited(ip: string) {
  const now = Date.now();
  const existing = ipBuckets.get(ip) ?? [];
  const recent = existing.filter((timestamp) => now - timestamp < WINDOW_MS);
  recent.push(now);
  ipBuckets.set(ip, recent);
  return recent.length > MAX_REQUESTS_PER_WINDOW;
}
