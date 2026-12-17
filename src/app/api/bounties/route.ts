import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { listBounties } from "@/lib/db/bounties";
import { createBountyService } from "@/lib/bounties/service";

const CREATE_RATE_LIMIT_MAX = 10;
const CREATE_RATE_LIMIT_WINDOW_MS = 60_000;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

// Lightweight in-memory per-process rate limiter (best-effort per serverless instance).
const createRateLimitBuckets = new Map<string, RateLimitBucket>();

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function checkCreateRateLimit(ip: string, now = Date.now()): {
  allowed: boolean;
  retryAfterSec: number;
} {
  if (createRateLimitBuckets.size > 1000) {
    for (const [key, bucket] of createRateLimitBuckets) {
      if (bucket.resetAt <= now) {
        createRateLimitBuckets.delete(key);
      }
    }
  }

  const existing = createRateLimitBuckets.get(ip);
  if (!existing || existing.resetAt <= now) {
    createRateLimitBuckets.set(ip, {
      count: 1,
      resetAt: now + CREATE_RATE_LIMIT_WINDOW_MS,
    });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= CREATE_RATE_LIMIT_MAX) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000)
    );
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export async function GET() {
  const db = await getDb();
  const bounties = await listBounties(db);
  return NextResponse.json({ ok: true, bounties });
}

export async function POST(request: Request) {
  const rate = checkCreateRateLimit(getClientIp(request));
  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        error: "Too many bounty creation requests. Please retry shortly.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", error: "Malformed JSON body" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const result = await createBountyService({ input: body, db });
  return NextResponse.json(result.body, { status: result.status });
}
