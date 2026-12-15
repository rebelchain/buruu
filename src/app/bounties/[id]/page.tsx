import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { getDb } from "@/lib/db/client";
import { normalizeConfiguredEnv } from "@/lib/env";
import { TrustlessWorkClient } from "@/lib/trustless-work/client";
import {
  getBountyWithEscrowService,
  type EscrowSyncStatus,
} from "@/lib/bounties/service";
import type { BountyRecord, WebhookDeliveryRecord } from "@/lib/db/bounties";
import {
  DEMO_SHOWCASE_ID,
  getDemoShowcasePayload,
  type BountyDetailPayload,
} from "@/lib/demo-seed";
import { AppHeader } from "@/components/app-header";
import { BountyDetailView } from "@/components/bounty-detail-view";

export const dynamic = "force-dynamic";

export default async function BountyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let payload: BountyDetailPayload | null = null;

  try {
    const db = await getDb();
    const twClient = normalizeConfiguredEnv(process.env.TRUSTLESS_WORK_API_KEY)
      ? new TrustlessWorkClient()
      : undefined;

    const result = await getBountyWithEscrowService({ id, db, twClient });
    if (result.status === 200 && result.body.ok) {
      payload = {
        bounty: result.body.bounty as BountyRecord,
        deliveries: result.body.deliveries as WebhookDeliveryRecord[],
        escrowState: result.body.escrowState as Record<string, unknown> | null,
        escrowSyncStatus: result.body.escrowSyncStatus as EscrowSyncStatus,
        cachedAt: String(result.body.cachedAt),
        isSimulated: false,
      };
    }
  } catch {
    // Fall back to deterministic DEMO_SEED if requesting demo-showcase
  }

  if (!payload && id === DEMO_SHOWCASE_ID) {
    payload = getDemoShowcasePayload();
  }

  if (!payload) {
    return (
      <div className="min-h-screen text-ink">
        <AppHeader isSimulated />
        <main className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface">
            <SearchX className="h-5 w-5 text-ink-muted" strokeWidth={1.65} />
          </div>
          <h1 className="mt-5 text-[1.5rem] font-light tracking-[-0.025em] text-ink">
            Bounty not found
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            No bounty record exists for <code className="font-mono text-ink">{id}</code> on this Stellar Testnet instance.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={`/bounties/${DEMO_SHOWCASE_ID}`}
              className="cta-pill inline-flex min-h-[44px] items-center gap-2 rounded-full bg-action-bg px-5 text-sm font-semibold text-action-ink hover:bg-action-hover"
            >
              <span>Inspect Demo Showcase</span>
            </Link>
            <Link
              href="/bounties"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-surface px-5 text-sm font-medium text-ink hover:bg-surface-hover"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.65} />
              <span>Back to Board</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return <BountyDetailView initialData={payload} />;
}
