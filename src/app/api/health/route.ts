import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";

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
    trustlessWorkConfigured: Boolean(process.env.TRUSTLESS_WORK_API_KEY),
    attestorConfigured: Boolean(process.env.CI_ATTESTOR_SECRET),
    webhookSecretConfigured: Boolean(process.env.GITHUB_WEBHOOK_SECRET),
  });
}
