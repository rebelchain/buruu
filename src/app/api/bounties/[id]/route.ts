import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { normalizeConfiguredEnv } from "@/lib/env";
import { TrustlessWorkClient } from "@/lib/trustless-work/client";
import {
  getBountyWithEscrowService,
  type EscrowSyncStatus,
} from "@/lib/bounties/service";
import { DEMO_SHOWCASE_ID, getDemoShowcasePayload } from "@/lib/demo-seed";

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
  if (result.status === 404 && id === DEMO_SHOWCASE_ID) {
    const showcase = getDemoShowcasePayload();
    let escrowState = showcase.escrowState;
    let escrowSyncStatus: EscrowSyncStatus = showcase.escrowSyncStatus;

    if (twClient && showcase.bounty.contract_id) {
      try {
        const liveEscrow = await twClient.getEscrowByContractId(
          showcase.bounty.contract_id,
          showcase.bounty.maintainer_address
        );
        if (liveEscrow) {
          escrowState = liveEscrow;
          escrowSyncStatus = "live";
        }
      } catch {
        // Keep verified historical snapshot if live indexer is temporarily unreachable
      }
    }

    return NextResponse.json(
      {
        ok: true,
        bounty: showcase.bounty,
        deliveries: showcase.deliveries,
        escrowState,
        escrowSyncStatus,
        cachedAt: new Date().toISOString(),
      },
      { status: 200 }
    );
  }

  return NextResponse.json(result.body, { status: result.status });
}
