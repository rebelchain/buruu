import { Keypair, Networks, TransactionBuilder } from "@stellar/stellar-sdk";
import { z } from "zod";
import type { Client } from "@libsql/client";
import { explorerTxUrl } from "@/lib/constants";
import {
  acquireMilestoneLock,
  claimDeliveryId,
  getBountyById,
  lockBountyTestHash,
  releaseMilestoneLock,
  unwrapMilestoneStep,
  updateDeliveryOutcome,
  updateMilestoneCheckpoint,
  type MilestoneCheckpointStep,
} from "@/lib/db/bounties";
import {
  TrustlessWorkClient,
  UpstreamTimeoutError,
} from "@/lib/trustless-work/client";
import { verifyWebhookSignature } from "@/lib/ci-verifier/hmac";

export const ciProofPayloadSchema = z.object({
  bountyId: z.string().min(1),
  repoSlug: z.string().min(3),
  prNumber: z.number().int().positive(),
  commitSha: z.string().min(7),
  stage: z.enum(["PROVE_BUG", "FIX_BUG"]),
  testFilePath: z.string().min(1),
  testSha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/, "testSha256 must be a 64-char lowercase hex SHA-256"),
  testResult: z.enum(["FAIL", "PASS"]),
});

export type CiProofPayload = z.infer<typeof ciProofPayloadSchema>;

/**
 * Signs an exact Trustless Work unsignedTransaction XDR without re-simulating
 * or mutating its operations, and returns deterministic txHash.
 */
export function signExactXdr(
  unsignedTransaction: string,
  secretKey: string
): { signedXdr: string; txHash: string } {
  const keypair = Keypair.fromSecret(secretKey);
  const tx = TransactionBuilder.fromXDR(unsignedTransaction, Networks.TESTNET);
  tx.sign(keypair);
  return {
    signedXdr: tx.toXDR(),
    txHash: Buffer.from(tx.hash()).toString("hex"),
  };
}

export function deriveTxHashFromSignedXdr(signedXdr: string): string {
  const tx = TransactionBuilder.fromXDR(signedXdr, Networks.TESTNET);
  return Buffer.from(tx.hash()).toString("hex");
}

export interface ProcessWebhookResult {
  status: number;
  body: Record<string, unknown>;
}

const STEP_ORDER: Record<MilestoneCheckpointStep, number> = {
  PENDING: 0,
  STATUS_CHANGED: 1,
  APPROVED: 2,
  RELEASED: 3,
};

export async function processCiProofWebhook(params: {
  rawBody: string;
  signatureHeader: string | null;
  deliveryId: string | null;
  db: Client;
  twClient: TrustlessWorkClient;
  webhookSecret: string;
  attestorSecret: string;
}): Promise<ProcessWebhookResult> {
  // 1. Verify HMAC-SHA256 signature BEFORE any DB write or upstream call
  if (
    !verifyWebhookSignature(
      params.rawBody,
      params.signatureHeader,
      params.webhookSecret
    )
  ) {
    return {
      status: 401,
      body: { ok: false, code: "UNAUTHORIZED", error: "Invalid webhook signature" },
    };
  }

  if (!params.deliveryId || params.deliveryId.trim().length === 0) {
    return {
      status: 400,
      body: { ok: false, code: "MISSING_DELIVERY_ID", error: "Missing X-Buruu-Delivery-Id header" },
    };
  }

  // 2. Parse & validate JSON payload with Zod
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(params.rawBody);
  } catch {
    return {
      status: 400,
      body: { ok: false, code: "INVALID_JSON", error: "Malformed JSON body" },
    };
  }

  const parsed = ciProofPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return {
      status: 400,
      body: {
        ok: false,
        code: "INVALID_PAYLOAD",
        error: parsed.error.issues.map((i) => i.message).join("; "),
      },
    };
  }
  const payload = parsed.data;

  // 3. Atomic replay / idempotency guard via webhook_deliveries primary key
  const claimed = await claimDeliveryId(params.db, {
    deliveryId: params.deliveryId,
    bountyId: payload.bountyId,
    stage: payload.stage,
    prNumber: payload.prNumber,
    commitSha: payload.commitSha,
    testFilePath: payload.testFilePath,
    testSha256: payload.testSha256,
    testResult: payload.testResult,
    outcome: "PROCESSING",
  });
  if (!claimed) {
    return {
      status: 409,
      body: {
        ok: false,
        code: "DUPLICATE_DELIVERY",
        error: `Delivery ${params.deliveryId} has already been processed`,
      },
    };
  }

  // 4. Load bounty & verify repo + contract readiness
  const bounty = await getBountyById(params.db, payload.bountyId);
  if (!bounty) {
    await updateDeliveryOutcome(params.db, params.deliveryId, "REJECTED", "Bounty not found");
    return {
      status: 404,
      body: { ok: false, code: "BOUNTY_NOT_FOUND", error: "Bounty not found" },
    };
  }

  if (bounty.repo_slug !== payload.repoSlug) {
    await updateDeliveryOutcome(params.db, params.deliveryId, "REJECTED", "Repository mismatch");
    return {
      status: 400,
      body: { ok: false, code: "REPO_MISMATCH", error: "Repository slug does not match bounty" },
    };
  }

  if (!bounty.contract_id) {
    await updateDeliveryOutcome(params.db, params.deliveryId, "REJECTED", "Escrow not deployed");
    return {
      status: 400,
      body: { ok: false, code: "ESCROW_NOT_DEPLOYED", error: "Bounty escrow is not deployed" },
    };
  }

  // 5. Enforce deterministic stage + SHA-256 anti-tampering invariants
  let milestoneNum: 1 | 2;
  let milestoneIndex: "0" | "1";

  if (payload.stage === "PROVE_BUG") {
    if (bounty.status !== "FUNDED") {
      await updateDeliveryOutcome(params.db, params.deliveryId, "REJECTED", `Invalid status ${bounty.status}`);
      return {
        status: 400,
        body: { ok: false, code: "INVALID_STATE", error: `Bounty must be FUNDED for PROVE_BUG (got ${bounty.status})` },
      };
    }
    if (payload.testResult !== "FAIL") {
      await updateDeliveryOutcome(params.db, params.deliveryId, "REJECTED", "PROVE_BUG requires FAIL");
      return {
        status: 422,
        body: { ok: false, code: "EXPECTED_FAIL", error: "Milestone 1 (PROVE_BUG) requires a failing reproduction test" },
      };
    }
    if (
      bounty.locked_test_sha256 &&
      bounty.locked_test_sha256 !== payload.testSha256
    ) {
      await updateDeliveryOutcome(params.db, params.deliveryId, "REJECTED", "Locked hash already exists with different digest");
      return {
        status: 422,
        body: { ok: false, code: "TEST_HASH_CONFLICT", error: "Milestone 1 hash already locked to a different file" },
      };
    }

    milestoneNum = 1;
    milestoneIndex = "0";
  } else {
    // FIX_BUG (Milestone 2)
    if (bounty.status !== "M1_PAID") {
      await updateDeliveryOutcome(params.db, params.deliveryId, "REJECTED", `Invalid status ${bounty.status}`);
      return {
        status: 400,
        body: { ok: false, code: "INVALID_STATE", error: `Bounty must be M1_PAID for FIX_BUG (got ${bounty.status})` },
      };
    }
    if (payload.testResult !== "PASS") {
      await updateDeliveryOutcome(params.db, params.deliveryId, "REJECTED", "FIX_BUG requires PASS");
      return {
        status: 422,
        body: { ok: false, code: "EXPECTED_PASS", error: "Milestone 2 (FIX_BUG) requires passing CI tests" },
      };
    }
    if (
      !bounty.locked_test_sha256 ||
      payload.testFilePath !== bounty.locked_test_path ||
      payload.testSha256 !== bounty.locked_test_sha256
    ) {
      await updateDeliveryOutcome(params.db, params.deliveryId, "REJECTED", "TEST_HASH_MISMATCH");
      return {
        status: 422,
        body: {
          ok: false,
          code: "TEST_HASH_MISMATCH",
          error: "Reproduction test file path or SHA-256 hash does not match Milestone 1 locked hash",
        },
      };
    }

    milestoneNum = 2;
    milestoneIndex = "1";
  }

  // 5b. Acquire atomic optimistic lock per bounty + milestone stage
  const lockAcquired = await acquireMilestoneLock(
    params.db,
    bounty.id,
    milestoneNum
  );
  if (!lockAcquired) {
    const latest = await getBountyById(params.db, bounty.id);
    const latestStep = latest
      ? milestoneNum === 1
        ? latest.m1_step
        : latest.m2_step
      : null;
    const alreadyClaimed =
      latestStep === "RELEASED" ||
      (milestoneNum === 1 && latest?.status !== "FUNDED") ||
      (milestoneNum === 2 && latest?.status !== "M1_PAID");
    const code = alreadyClaimed
      ? "MILESTONE_ALREADY_CLAIMED"
      : "CONCURRENT_PROCESSING";
    const error = alreadyClaimed
      ? `Milestone ${milestoneNum} has already been claimed`
      : `Milestone ${milestoneNum} is currently being processed by another delivery`;

    await updateDeliveryOutcome(params.db, params.deliveryId, "REJECTED", error);
    return {
      status: 409,
      body: { ok: false, code, error },
    };
  }

  // Reload bounty under lock so we resume from the exact committed checkpoint
  const lockedBounty = (await getBountyById(params.db, bounty.id)) ?? bounty;
  let currentStep: MilestoneCheckpointStep = unwrapMilestoneStep(
    milestoneNum === 1 ? lockedBounty.m1_step : lockedBounty.m2_step
  );

  if (payload.stage === "PROVE_BUG") {
    if (
      lockedBounty.locked_test_sha256 &&
      lockedBounty.locked_test_sha256 !== payload.testSha256
    ) {
      if (currentStep !== "RELEASED") {
        await releaseMilestoneLock(params.db, lockedBounty.id, milestoneNum, currentStep);
      }
      await updateDeliveryOutcome(
        params.db,
        params.deliveryId,
        "REJECTED",
        "Locked hash already exists with different digest"
      );
      return {
        status: 422,
        body: {
          ok: false,
          code: "TEST_HASH_CONFLICT",
          error: "Milestone 1 hash already locked to a different file",
        },
      };
    }

    if (!lockedBounty.locked_test_sha256) {
      await lockBountyTestHash(
        params.db,
        lockedBounty.id,
        payload.testFilePath,
        payload.testSha256
      );
    }
  }

  // 6. Execute 3-step CI_ATTESTOR payout with per-step checkpointing
  const attestorAddress = Keypair.fromSecret(params.attestorSecret).publicKey();
  const evidence = `pr#${payload.prNumber}@${payload.commitSha.slice(0, 12)} sha256:${payload.testSha256}`;

  try {
    if (STEP_ORDER[currentStep] < STEP_ORDER.STATUS_CHANGED) {
      const statusResp = await params.twClient.changeMilestoneStatus({
        contractId: bounty.contract_id,
        milestoneIndex,
        newStatus: payload.stage === "PROVE_BUG" ? "reproduction_verified" : "fix_verified",
        newEvidence: evidence,
        serviceProvider: attestorAddress,
      });
      if (!statusResp.unsignedTransaction) {
        throw new Error("Trustless Work change-milestone-status returned no unsignedTransaction");
      }
      const { signedXdr } = signExactXdr(statusResp.unsignedTransaction, params.attestorSecret);
      await params.twClient.sendTransaction(signedXdr);
      await updateMilestoneCheckpoint(
        params.db,
        lockedBounty.id,
        milestoneNum,
        "PROCESSING_STATUS_CHANGED"
      );
      currentStep = "STATUS_CHANGED";
    }

    if (STEP_ORDER[currentStep] < STEP_ORDER.APPROVED) {
      const approveResp = await params.twClient.approveMilestone({
        contractId: bounty.contract_id,
        milestoneIndex,
        approver: attestorAddress,
      });
      if (!approveResp.unsignedTransaction) {
        throw new Error("Trustless Work approve-milestone returned no unsignedTransaction");
      }
      const { signedXdr } = signExactXdr(approveResp.unsignedTransaction, params.attestorSecret);
      await params.twClient.sendTransaction(signedXdr);
      await updateMilestoneCheckpoint(
        params.db,
        lockedBounty.id,
        milestoneNum,
        "PROCESSING_APPROVED"
      );
      currentStep = "APPROVED";
    }

    let releaseTxHash =
      milestoneNum === 1
        ? lockedBounty.m1_release_tx_hash
        : lockedBounty.m2_release_tx_hash;

    if (STEP_ORDER[currentStep] < STEP_ORDER.RELEASED) {
      const releaseResp = await params.twClient.releaseMilestoneFunds({
        contractId: bounty.contract_id,
        milestoneIndex,
        releaseSigner: attestorAddress,
      });
      if (!releaseResp.unsignedTransaction) {
        throw new Error("Trustless Work release-milestone-funds returned no unsignedTransaction");
      }
      const { signedXdr, txHash } = signExactXdr(
        releaseResp.unsignedTransaction,
        params.attestorSecret
      );
      await params.twClient.sendTransaction(signedXdr);
      releaseTxHash = txHash;
      await updateMilestoneCheckpoint(
        params.db,
        lockedBounty.id,
        milestoneNum,
        "RELEASED",
        releaseTxHash
      );
      currentStep = "RELEASED";
    }

    await updateDeliveryOutcome(params.db, params.deliveryId, "ACCEPTED");

    return {
      status: 200,
      body: {
        ok: true,
        bountyId: lockedBounty.id,
        stage: payload.stage,
        milestoneIndex: Number(milestoneIndex),
        lockedTestSha256: payload.testSha256,
        releaseTxHash,
        explorerUrl: releaseTxHash ? explorerTxUrl(releaseTxHash) : null,
      },
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (currentStep !== "RELEASED") {
      await releaseMilestoneLock(params.db, lockedBounty.id, milestoneNum, currentStep);
    }
    await updateDeliveryOutcome(params.db, params.deliveryId, "FAILED_UPSTREAM", message);

    if (err instanceof UpstreamTimeoutError) {
      return {
        status: 504,
        body: {
          ok: false,
          code: "UPSTREAM_TIMEOUT",
          error: message,
          lastCheckpoint: currentStep,
        },
      };
    }

    return {
      status: 502,
      body: {
        ok: false,
        code: "UPSTREAM_ERROR",
        error: message,
        lastCheckpoint: currentStep,
      },
    };
  }
}
