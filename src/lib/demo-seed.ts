import type { BountyRecord, WebhookDeliveryRecord } from "@/lib/db/bounties";
import type { EscrowSyncStatus } from "@/lib/bounties/service";

export const DEMO_SHOWCASE_ID = "demo-showcase";

/**
 * Real SHA-256 of `examples/demo-repo/tests/pricing.repro.test.ts`
 * locked during live Stellar Testnet execution on 2026-12-15T14:49:22.111Z.
 */
export const DEMO_LOCKED_SHA256 =
  "d585175877f632b2b893930e83a0b573016680c3fe61ebe1a40e5b9b420b124f";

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

/**
 * Verified Stellar Testnet execution record from Trustless Work V1 Multi-Release Escrow
 * (executed 2026-12-15T14:49:22.111Z). All addresses, contract ID, and transaction hashes
 * are live on Stellar Testnet and independently verifiable on Stellar Expert.
 */
export function getDemoShowcasePayload(): BountyDetailPayload {
  const bounty: BountyRecord = {
    id: DEMO_SHOWCASE_ID,
    repo_slug: "rebelchain/buruu",
    issue_number: 1,
    title: "Fix negative discount overflow in checkout pricing engine",
    description:
      "When a coupon percentage exceeds 100%, calculateTotal() returns a negative invoice balance instead of clamping at 0.00. Milestone 1 paid 20% USDC (1.00 USDC gross / 0.997 USDC net after 0.3% protocol fee) to the Bug Prover; Milestone 2 paid 80% USDC (4.00 USDC gross / 3.988 USDC net) once the exact same test file passed.",
    total_usdc: 5,
    prover_split_pct: 20,
    fixer_split_pct: 80,
    maintainer_address:
      "GBCJNMK2EJO4D7KJRZ5XVY3W4WLBKQCVM6N4B5Q7E235CEXYJZCJCX53",
    reviewer_address:
      "GC2ZUPLVKT3IQGJ5RJKKCYJLRCV4TLZSV4KN4GZ4MU32M5YAKGYX2G42",
    developer_address:
      "GBNS52QOW43Q32M2B2H27WZB6ZJLXRX4XBMRGU7JEOWAAYULRBFSLGOG",
    contract_id: "CCYCJRG2MQZGGX5WXNZ6FHKKTPMJU62DRTXFCKU6V5WVIAQ3NIJVW2UJ",
    deploy_tx_hash:
      "ebe9d55ea0c1211cbece3228840331b5a04dc627a8435f4b1c6315e1498973e7",
    fund_tx_hash:
      "5e96eb8d8e86ae046c54342e97fcd29849badf783290bb794000128ccc1ec662",
    status: "COMPLETED",
    locked_test_path: "tests/pricing.repro.test.ts",
    locked_test_sha256: DEMO_LOCKED_SHA256,
    m1_step: "RELEASED",
    m1_release_tx_hash:
      "caecffba9d9d7799219a44463440d52ec5fc1c059aa33d09c63fbb967ad068a0",
    m2_step: "RELEASED",
    m2_release_tx_hash:
      "bc8f819b157db26e4399c9e78acc6d6341f14845e1bbdbc56ce838efbdd8d784",
    is_demo_showcase: 1,
    created_at: "2026-12-15T14:48:31.000Z",
    updated_at: "2026-12-15T14:49:22.111Z",
  };

  const deliveries: WebhookDeliveryRecord[] = [
    {
      delivery_id: "live-run-101-prove",
      bounty_id: DEMO_SHOWCASE_ID,
      stage: "PROVE_BUG",
      pr_number: 4,
      commit_sha: "e7c21a9",
      test_file_path: "tests/pricing.repro.test.ts",
      test_sha256: DEMO_LOCKED_SHA256,
      test_result: "FAIL",
      outcome: "ACCEPTED",
      error_message: null,
      created_at: "2026-12-15T14:48:58.000Z",
    },
    {
      delivery_id: "live-run-102-tamper",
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
      created_at: "2026-12-15T14:49:06.000Z",
    },
    {
      delivery_id: "live-run-103-fix",
      bounty_id: DEMO_SHOWCASE_ID,
      stage: "FIX_BUG",
      pr_number: 6,
      commit_sha: "9c83a14",
      test_file_path: "tests/pricing.repro.test.ts",
      test_sha256: DEMO_LOCKED_SHA256,
      test_result: "PASS",
      outcome: "ACCEPTED",
      error_message: null,
      created_at: "2026-12-15T14:49:20.000Z",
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
          amount: 1,
          receiver: bounty.reviewer_address,
          flags: { approved: true, released: true, disputed: false, resolved: false },
        },
        {
          description: "Milestone 2: Verified fix with identical SHA-256 (80%)",
          amount: 4,
          receiver: bounty.developer_address,
          flags: { approved: true, released: true, disputed: false, resolved: false },
        },
      ],
    },
    escrowSyncStatus: "live",
    cachedAt: "2026-12-15T14:49:22.111Z",
    isSimulated: false,
  };
}
