import type { Client, Row } from "@libsql/client";

export type BountyStatus =
  | "DRAFT"
  | "DEPLOYED_UNFUNDED"
  | "FUNDED"
  | "M1_PAID"
  | "COMPLETED";

export type MilestoneCheckpointStep =
  | "PENDING"
  | "STATUS_CHANGED"
  | "APPROVED"
  | "RELEASED";

export type MilestoneLockStep =
  | "PROCESSING_PENDING"
  | "PROCESSING_STATUS_CHANGED"
  | "PROCESSING_APPROVED";

export type MilestoneStep = MilestoneCheckpointStep | MilestoneLockStep;

export type DeliveryOutcome =
  | "PROCESSING"
  | "ACCEPTED"
  | "REJECTED"
  | "FAILED_UPSTREAM";

export const DEFAULT_MILESTONE_LOCK_TTL_MS = 90_000;

export function unwrapMilestoneStep(
  step: MilestoneStep
): MilestoneCheckpointStep {
  switch (step) {
    case "PROCESSING_PENDING":
      return "PENDING";
    case "PROCESSING_STATUS_CHANGED":
      return "STATUS_CHANGED";
    case "PROCESSING_APPROVED":
      return "APPROVED";
    default:
      return step;
  }
}

export function isMilestoneProcessing(step: MilestoneStep): boolean {
  return (
    step === "PROCESSING_PENDING" ||
    step === "PROCESSING_STATUS_CHANGED" ||
    step === "PROCESSING_APPROVED"
  );
}

export interface BountyRecord {
  id: string;
  repo_slug: string;
  issue_number: number;
  title: string;
  description: string;
  total_usdc: number;
  prover_split_pct: number;
  fixer_split_pct: number;
  maintainer_address: string;
  reviewer_address: string;
  developer_address: string;
  contract_id: string | null;
  deploy_tx_hash: string | null;
  fund_tx_hash: string | null;
  status: BountyStatus;
  locked_test_path: string | null;
  locked_test_sha256: string | null;
  m1_step: MilestoneStep;
  m1_release_tx_hash: string | null;
  m2_step: MilestoneStep;
  m2_release_tx_hash: string | null;
  is_demo_showcase: number;
  created_at: string;
  updated_at: string;
}

export interface CreateBountyInput {
  id: string;
  repo_slug: string;
  issue_number: number;
  title: string;
  description: string;
  total_usdc: number;
  prover_split_pct?: number;
  fixer_split_pct?: number;
  maintainer_address: string;
  reviewer_address: string;
  developer_address: string;
  is_demo_showcase?: number;
}

function rowToBounty(row: Row): BountyRecord {
  return {
    id: String(row.id),
    repo_slug: String(row.repo_slug),
    issue_number: Number(row.issue_number),
    title: String(row.title),
    description: String(row.description),
    total_usdc: Number(row.total_usdc),
    prover_split_pct: Number(row.prover_split_pct),
    fixer_split_pct: Number(row.fixer_split_pct),
    maintainer_address: String(row.maintainer_address),
    reviewer_address: String(row.reviewer_address),
    developer_address: String(row.developer_address),
    contract_id: row.contract_id ? String(row.contract_id) : null,
    deploy_tx_hash: row.deploy_tx_hash ? String(row.deploy_tx_hash) : null,
    fund_tx_hash: row.fund_tx_hash ? String(row.fund_tx_hash) : null,
    status: String(row.status) as BountyStatus,
    locked_test_path: row.locked_test_path ? String(row.locked_test_path) : null,
    locked_test_sha256: row.locked_test_sha256
      ? String(row.locked_test_sha256)
      : null,
    m1_step: String(row.m1_step) as MilestoneStep,
    m1_release_tx_hash: row.m1_release_tx_hash
      ? String(row.m1_release_tx_hash)
      : null,
    m2_step: String(row.m2_step) as MilestoneStep,
    m2_release_tx_hash: row.m2_release_tx_hash
      ? String(row.m2_release_tx_hash)
      : null,
    is_demo_showcase: Number(row.is_demo_showcase ?? 0),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function createBounty(
  db: Client,
  input: CreateBountyInput
): Promise<BountyRecord> {
  const now = new Date().toISOString();
  const prover = input.prover_split_pct ?? 20;
  const fixer = input.fixer_split_pct ?? 80;

  await db.execute({
    sql: `
      INSERT INTO bounties (
        id, repo_slug, issue_number, title, description, total_usdc,
        prover_split_pct, fixer_split_pct, maintainer_address,
        reviewer_address, developer_address, status, m1_step, m2_step,
        is_demo_showcase, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', 'PENDING', 'PENDING', ?, ?, ?)
    `,
    args: [
      input.id,
      input.repo_slug,
      input.issue_number,
      input.title,
      input.description,
      input.total_usdc,
      prover,
      fixer,
      input.maintainer_address,
      input.reviewer_address,
      input.developer_address,
      input.is_demo_showcase ?? 0,
      now,
      now,
    ],
  });

  const created = await getBountyById(db, input.id);
  if (!created) {
    throw new Error("Failed to load created bounty");
  }
  return created;
}

export async function getBountyById(
  db: Client,
  id: string
): Promise<BountyRecord | null> {
  const res = await db.execute({
    sql: "SELECT * FROM bounties WHERE id = ? LIMIT 1",
    args: [id],
  });
  if (res.rows.length === 0) return null;
  return rowToBounty(res.rows[0]);
}

export async function listBounties(db: Client): Promise<BountyRecord[]> {
  const res = await db.execute(
    "SELECT * FROM bounties ORDER BY is_demo_showcase DESC, created_at DESC"
  );
  return res.rows.map(rowToBounty);
}

export async function markBountyDeployed(
  db: Client,
  id: string,
  contractId: string,
  deployTxHash: string
): Promise<void> {
  await db.execute({
    sql: `
      UPDATE bounties
      SET contract_id = ?, deploy_tx_hash = ?, status = 'DEPLOYED_UNFUNDED', updated_at = ?
      WHERE id = ?
    `,
    args: [contractId, deployTxHash, new Date().toISOString(), id],
  });
}

export async function markBountyFunded(
  db: Client,
  id: string,
  fundTxHash: string
): Promise<void> {
  await db.execute({
    sql: `
      UPDATE bounties
      SET fund_tx_hash = ?, status = 'FUNDED', updated_at = ?
      WHERE id = ?
    `,
    args: [fundTxHash, new Date().toISOString(), id],
  });
}

export async function lockBountyTestHash(
  db: Client,
  id: string,
  testPath: string,
  testSha256: string
): Promise<void> {
  await db.execute({
    sql: `
      UPDATE bounties
      SET locked_test_path = ?, locked_test_sha256 = ?, updated_at = ?
      WHERE id = ? AND locked_test_sha256 IS NULL
    `,
    args: [testPath, testSha256, new Date().toISOString(), id],
  });
}

/**
 * Atomically acquires an optimistic in-flight lock on a bounty milestone.
 * Allows taking over a stale lock if a previous worker crashed without releasing it.
 */
export async function acquireMilestoneLock(
  db: Client,
  id: string,
  milestone: 1 | 2,
  lockTtlMs = DEFAULT_MILESTONE_LOCK_TTL_MS
): Promise<boolean> {
  const now = new Date();
  const nowIso = now.toISOString();
  const staleBeforeIso = new Date(now.getTime() - lockTtlMs).toISOString();
  const stepCol = milestone === 1 ? "m1_step" : "m2_step";
  const expectedStatus: BountyStatus = milestone === 1 ? "FUNDED" : "M1_PAID";

  const res = await db.execute({
    sql: `
      UPDATE bounties
      SET
        ${stepCol} = CASE ${stepCol}
          WHEN 'PENDING' THEN 'PROCESSING_PENDING'
          WHEN 'STATUS_CHANGED' THEN 'PROCESSING_STATUS_CHANGED'
          WHEN 'APPROVED' THEN 'PROCESSING_APPROVED'
          ELSE ${stepCol}
        END,
        updated_at = ?
      WHERE id = ?
        AND status = ?
        AND (
          ${stepCol} IN ('PENDING', 'STATUS_CHANGED', 'APPROVED')
          OR (
            ${stepCol} IN ('PROCESSING_PENDING', 'PROCESSING_STATUS_CHANGED', 'PROCESSING_APPROVED')
            AND updated_at <= ?
          )
        )
    `,
    args: [nowIso, id, expectedStatus, staleBeforeIso],
  });

  return res.rowsAffected === 1;
}

/**
 * Releases an in-flight milestone lock back to its clean checkpoint step
 * so a subsequent retry can resume cleanly after an upstream failure/timeout.
 */
export async function releaseMilestoneLock(
  db: Client,
  id: string,
  milestone: 1 | 2,
  checkpoint: Exclude<MilestoneCheckpointStep, "RELEASED">
): Promise<void> {
  const nowIso = new Date().toISOString();
  const stepCol = milestone === 1 ? "m1_step" : "m2_step";
  await db.execute({
    sql: `
      UPDATE bounties
      SET ${stepCol} = ?, updated_at = ?
      WHERE id = ?
        AND ${stepCol} IN ('PROCESSING_PENDING', 'PROCESSING_STATUS_CHANGED', 'PROCESSING_APPROVED')
    `,
    args: [checkpoint, nowIso, id],
  });
}

export async function updateMilestoneCheckpoint(
  db: Client,
  id: string,
  milestone: 1 | 2,
  step: MilestoneStep,
  releaseTxHash?: string
): Promise<void> {
  const now = new Date().toISOString();
  if (milestone === 1) {
    const nextStatus = step === "RELEASED" ? "M1_PAID" : null;
    await db.execute({
      sql: nextStatus
        ? `UPDATE bounties SET m1_step = ?, m1_release_tx_hash = ?, status = ?, updated_at = ? WHERE id = ?`
        : `UPDATE bounties SET m1_step = ?, updated_at = ? WHERE id = ?`,
      args: nextStatus
        ? [step, releaseTxHash ?? null, nextStatus, now, id]
        : [step, now, id],
    });
  } else {
    const nextStatus = step === "RELEASED" ? "COMPLETED" : null;
    await db.execute({
      sql: nextStatus
        ? `UPDATE bounties SET m2_step = ?, m2_release_tx_hash = ?, status = ?, updated_at = ? WHERE id = ?`
        : `UPDATE bounties SET m2_step = ?, updated_at = ? WHERE id = ?`,
      args: nextStatus
        ? [step, releaseTxHash ?? null, nextStatus, now, id]
        : [step, now, id],
    });
  }
}

export interface WebhookDeliveryRecord {
  delivery_id: string;
  bounty_id: string;
  stage: "PROVE_BUG" | "FIX_BUG";
  pr_number: number;
  commit_sha: string;
  test_file_path: string;
  test_sha256: string;
  test_result: "FAIL" | "PASS";
  outcome: DeliveryOutcome;
  error_message: string | null;
  created_at: string;
}

export interface WebhookDeliveryInsert {
  deliveryId: string;
  bountyId: string;
  stage: "PROVE_BUG" | "FIX_BUG";
  prNumber: number;
  commitSha: string;
  testFilePath: string;
  testSha256: string;
  testResult: "FAIL" | "PASS";
  outcome: DeliveryOutcome;
  errorMessage?: string;
}

function rowToDelivery(row: Row): WebhookDeliveryRecord {
  return {
    delivery_id: String(row.delivery_id),
    bounty_id: String(row.bounty_id),
    stage: String(row.stage) as "PROVE_BUG" | "FIX_BUG",
    pr_number: Number(row.pr_number),
    commit_sha: String(row.commit_sha),
    test_file_path: String(row.test_file_path),
    test_sha256: String(row.test_sha256),
    test_result: String(row.test_result) as "FAIL" | "PASS",
    outcome: String(row.outcome) as DeliveryOutcome,
    error_message: row.error_message ? String(row.error_message) : null,
    created_at: String(row.created_at),
  };
}

export async function listDeliveriesByBountyId(
  db: Client,
  bountyId: string
): Promise<WebhookDeliveryRecord[]> {
  const res = await db.execute({
    sql: `
      SELECT * FROM webhook_deliveries
      WHERE bounty_id = ?
      ORDER BY created_at ASC
    `,
    args: [bountyId],
  });
  return res.rows.map(rowToDelivery);
}

/**
 * Atomically inserts a delivery_id. Returns true if inserted, false if duplicate.
 */
export async function claimDeliveryId(
  db: Client,
  entry: WebhookDeliveryInsert
): Promise<boolean> {
  try {
    await db.execute({
      sql: `
        INSERT INTO webhook_deliveries (
          delivery_id, bounty_id, stage, pr_number, commit_sha,
          test_file_path, test_sha256, test_result, outcome, error_message, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        entry.deliveryId,
        entry.bountyId,
        entry.stage,
        entry.prNumber,
        entry.commitSha,
        entry.testFilePath,
        entry.testSha256,
        entry.testResult,
        entry.outcome,
        entry.errorMessage ?? null,
        new Date().toISOString(),
      ],
    });
    return true;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (
      msg.includes("UNIQUE constraint failed") ||
      msg.includes("SQLITE_CONSTRAINT")
    ) {
      return false;
    }
    throw err;
  }
}

export async function updateDeliveryOutcome(
  db: Client,
  deliveryId: string,
  outcome: DeliveryOutcome,
  errorMessage?: string
): Promise<void> {
  await db.execute({
    sql: `
      UPDATE webhook_deliveries
      SET outcome = ?, error_message = ?
      WHERE delivery_id = ?
    `,
    args: [outcome, errorMessage ?? null, deliveryId],
  });
}
