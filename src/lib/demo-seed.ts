import type { BountyRecord, WebhookDeliveryRecord } from "@/lib/db/bounties";
import type { EscrowSyncStatus } from "@/lib/bounties/service";

export const DEMO_SHOWCASE_ID = "demo-showcase";

export const DEMO_LOCKED_SHA256 =
  "a84f3d9c1b2e70458f6a91c3d2e5b7a1048f6c92e3d1a5b7c8e9f0123456789a";

export const DEMO_TAMPERED_SHA256 =
  "9f10c44e77b8a2013e5d6f89c0a1b2c3d4e5f60718293a4b5c6d7e8f9a0b1c2d";

export interface BountyDetailPayload {
  bounty: BountyRecord;
  deliveries: WebhookDeliveryRecord[];
  escrowState: Record<string, unknown> | null;
  escrowSyncStatus: EscrowSyncStatus;
  cachedAt: string;
  isSimulated: boolean;
}

export function getDemoShowcasePayload(): BountyDetailPayload {
  const bounty: BountyRecord = {
    id: DEMO_SHOWCASE_ID,
    repo_slug: "rebel/buruu-demo-repo",
    issue_number: 1,
    title: "Fix negative discount overflow in checkout pricing engine",
    description:
      "When a coupon percentage exceeds 100%, calculateTotal() returns a negative invoice balance instead of clamping at 0.00. Milestone 1 pays 20% USDC to the contributor who locks a failing reproduction test; Milestone 2 pays 80% USDC once the exact same test file passes.",
    total_usdc: 100,
    prover_split_pct: 20,
    fixer_split_pct: 80,
    maintainer_address:
      "GDEMOMAINTAINER7K4W2P8Q9R3T5V6X7Y8Z2A4B6C8D9E1F2G3H4J5K6",
    reviewer_address:
      "GDEMOREVIEWER2M9N4P6Q8R1S3T5U7V9W2X4Y6Z8A1B3C5D7E9F2G4H6",
    developer_address:
      "GDEMODEVELOPER8L3K5J7H9G1F3D5S7A9P2O4I6U8Y1T3R5E7W9Q2M4N",
    contract_id: "CDEMOTRUSTLESSWORKV1MULTIRELEASEESCROW000000000000000001",
    deploy_tx_hash:
      "1111111111111111111111111111111111111111111111111111111111111111",
    fund_tx_hash:
      "2222222222222222222222222222222222222222222222222222222222222222",
    status: "COMPLETED",
    locked_test_path: "tests/pricing.repro.test.ts",
    locked_test_sha256: DEMO_LOCKED_SHA256,
    m1_step: "RELEASED",
    m1_release_tx_hash:
      "3333333333333333333333333333333333333333333333333333333333333333",
    m2_step: "RELEASED",
    m2_release_tx_hash:
      "4444444444444444444444444444444444444444444444444444444444444444",
    is_demo_showcase: 1,
    created_at: "2026-12-15T01:00:00.000Z",
    updated_at: "2026-12-15T01:18:42.000Z",
  };

  const deliveries: WebhookDeliveryRecord[] = [
    {
      delivery_id: "demo-run-101-prove",
      bounty_id: DEMO_SHOWCASE_ID,
      stage: "PROVE_BUG",
      pr_number: 4,
      commit_sha: "e7c21a9",
      test_file_path: "tests/pricing.repro.test.ts",
      test_sha256: DEMO_LOCKED_SHA256,
      test_result: "FAIL",
      outcome: "ACCEPTED",
      error_message: null,
      created_at: "2026-12-15T01:06:14.000Z",
    },
    {
      delivery_id: "demo-run-102-tamper",
      bounty_id: DEMO_SHOWCASE_ID,
      stage: "FIX_BUG",
      pr_number: 5,
      commit_sha: "b41d0f2",
      test_file_path: "tests/pricing.repro.test.ts",
      test_sha256: DEMO_TAMPERED_SHA256,
      test_result: "PASS",
      outcome: "REJECTED",
      error_message:
        "422 TEST_HASH_MISMATCH: Submitted test SHA-256 does not match locked Milestone 1 hash. Payout blocked.",
      created_at: "2026-12-15T01:11:05.000Z",
    },
    {
      delivery_id: "demo-run-103-fix",
      bounty_id: DEMO_SHOWCASE_ID,
      stage: "FIX_BUG",
      pr_number: 6,
      commit_sha: "9c83a14",
      test_file_path: "tests/pricing.repro.test.ts",
      test_sha256: DEMO_LOCKED_SHA256,
      test_result: "PASS",
      outcome: "ACCEPTED",
      error_message: null,
      created_at: "2026-12-15T01:18:42.000Z",
    },
  ];

  return {
    bounty,
    deliveries,
    escrowState: {
      contractId: bounty.contract_id,
      balance: 0,
      isActive: false,
      milestones: [
        {
          description: "Milestone 1: Failing reproduction test (20%)",
          amount: 20,
          receiver: bounty.reviewer_address,
          flags: { approved: true, released: true, disputed: false, resolved: false },
        },
        {
          description: "Milestone 2: Verified fix with identical SHA-256 (80%)",
          amount: 80,
          receiver: bounty.developer_address,
          flags: { approved: true, released: true, disputed: false, resolved: false },
        },
      ],
    },
    escrowSyncStatus: "live",
    cachedAt: "2026-12-15T01:18:45.000Z",
    isSimulated: true,
  };
}
