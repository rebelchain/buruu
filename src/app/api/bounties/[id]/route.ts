import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { normalizeConfiguredEnv } from "@/lib/env";
import { TrustlessWorkClient } from "@/lib/trustless-work/client";
import { getBountyWithEscrowService } from "@/lib/bounties/service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = await getDb();
  const twClient = normalizeConfiguredEnv(process.env.TRUSTLESS_WORK_API_KEY)
    ? new TrustlessWorkClient()
    : undefined;

  const result = await getBountyWithEscrowService({ id, db, twClient });
  return NextResponse.json(result.body, { status: result.status });
}
