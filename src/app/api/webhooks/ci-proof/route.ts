import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { normalizeConfiguredEnv } from "@/lib/env";
import { TrustlessWorkClient } from "@/lib/trustless-work/client";
import { processCiProofWebhook } from "@/lib/ci-verifier/attestor";

export async function POST(request: Request) {
  const webhookSecret = normalizeConfiguredEnv(process.env.GITHUB_WEBHOOK_SECRET);
  const attestorSecret = normalizeConfiguredEnv(process.env.CI_ATTESTOR_SECRET);

  if (!webhookSecret || !attestorSecret) {
    return NextResponse.json(
      {
        ok: false,
        code: "SERVER_MISCONFIGURED",
        error: "GITHUB_WEBHOOK_SECRET or CI_ATTESTOR_SECRET is not configured",
      },
      { status: 500 }
    );
  }

  const rawBody = await request.text();
  const signatureHeader = request.headers.get("x-buruu-signature-256");
  const deliveryId = request.headers.get("x-buruu-delivery-id");

  const db = await getDb();
  const twClient = new TrustlessWorkClient();

  const result = await processCiProofWebhook({
    rawBody,
    signatureHeader,
    deliveryId,
    db,
    twClient,
    webhookSecret,
    attestorSecret,
  });

  return NextResponse.json(result.body, { status: result.status });
}
