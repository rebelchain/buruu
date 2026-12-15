import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { normalizeConfiguredEnv } from "@/lib/env";

export async function GET() {
  let dbReady = false;
  try {
    const db = await getDb();
    await db.execute("SELECT 1");
    dbReady = true;
  } catch {
    dbReady = false;
  }

  return NextResponse.json({
    ok: dbReady,
    network: "testnet",
    db: dbReady ? "ready" : "error",
    trustlessWorkConfigured: Boolean(
      normalizeConfiguredEnv(process.env.TRUSTLESS_WORK_API_KEY)
    ),
    attestorConfigured: Boolean(
      normalizeConfiguredEnv(process.env.CI_ATTESTOR_SECRET)
    ),
    webhookSecretConfigured: Boolean(
      normalizeConfiguredEnv(process.env.GITHUB_WEBHOOK_SECRET)
    ),
  });
}
