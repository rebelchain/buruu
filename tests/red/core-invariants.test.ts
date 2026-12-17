import { describe, it, expect, beforeEach } from "vitest";
import {
  Account,
  BASE_FEE,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";
import type { Client } from "@libsql/client";
import { createDbClient, initSchema } from "@/lib/db/client";
import {
  createBounty,
  getBountyById,
  listDeliveriesByBountyId,
  markBountyDeployed,
  markBountyFunded,
} from "@/lib/db/bounties";
import {
  buildDeployMultiReleasePayload,
  TrustlessWorkClient,
} from "@/lib/trustless-work/client";
import { computeWebhookSignature } from "@/lib/ci-verifier/hmac";
import {
  processCiProofWebhook,
  signExactXdr,
} from "@/lib/ci-verifier/attestor";
import { USDC_TESTNET_ISSUER } from "@/lib/constants";

const WEBHOOK_SECRET = "test_webhook_secret_32_bytes_hex_0123456789abcdef";
const TEST_SHA_LOCKED =
  "a".repeat(64);
const TEST_SHA_TAMPERED =
  "b".repeat(64);

function makeUnsignedTestnetXdr(sourcePubKey: string, seq = "100"): string {
  const account = new Account(sourcePubKey, seq);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      Operation.manageData({
        name: "buruu_test",
        value: "v1",
      })
    )
    .setTimeout(30)
    .build();
  return tx.toXDR();
}

interface RecordedCall {
  url: string;
  method: string;
  body: Record<string, unknown> | null;
}

function createMockTwClient(
  attestorPubKey: string,
  options?: {
    timeoutMs?: number;
    hangOnPath?: string;
    delayMs?: number;
    onCall?: (call: RecordedCall) => void;
  }
) {
  const calls: RecordedCall[] = [];
  let seqCounter = 100;

  const fetchImpl: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body =
      typeof init?.body === "string"
        ? (JSON.parse(init.body) as Record<string, unknown>)
        : null;
    const call: RecordedCall = { url, method, body };
    calls.push(call);
    options?.onCall?.(call);

    if (options?.delayMs && options.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    }

    if (options?.hangOnPath && url.includes(options.hangOnPath)) {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          const abortErr = new Error("Aborted");
          abortErr.name = "AbortError";
          reject(abortErr);
        });
      });
    }

    if (url.includes("/helper/send-transaction")) {
      return new Response(
        JSON.stringify({ status: "SUCCESS", message: "Transaction submitted" }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    seqCounter += 1;
    const unsignedTransaction = makeUnsignedTestnetXdr(
      attestorPubKey,
      String(seqCounter)
    );
    return new Response(
      JSON.stringify({ status: "SUCCESS", unsignedTransaction }),
      { status: 201, headers: { "Content-Type": "application/json" } }
    );
  };

  const client = new TrustlessWorkClient({
    baseUrl: "https://dev.api.trustlesswork.com",
    apiKey: "test-v1-key",
    timeoutMs: options?.timeoutMs ?? 5000,
    fetchImpl,
  });

  return { client, calls };
}

describe("Buruu Gate 5 Mandatory Red-Green Suite", () => {
  let db: Client;
  let attestorKp: Keypair;
  let maintainerKp: Keypair;
  let reviewerKp: Keypair;
  let developerKp: Keypair;

  beforeEach(async () => {
    db = createDbClient(":memory:");
    await initSchema(db);
    attestorKp = Keypair.random();
    maintainerKp = Keypair.random();
    reviewerKp = Keypair.random();
    developerKp = Keypair.random();

    await createBounty(db, {
      id: "bounty-1",
      repo_slug: "rebel/buruu-demo-repo",
      issue_number: 1,
      title: "Fix integer rounding bug",
      description: "Repro test fails on edge case",
      total_usdc: 100,
      prover_split_pct: 20,
      fixer_split_pct: 80,
      maintainer_address: maintainerKp.publicKey(),
      reviewer_address: reviewerKp.publicKey(),
      developer_address: developerKp.publicKey(),
    });
    await markBountyDeployed(db, "bounty-1", "CDEMOESCROWCONTRACT123", "deployhash1");
    await markBountyFunded(db, "bounty-1", "fundhash1");
  });

  it("1. test_webhook_rejects_invalid_hmac_signature", async () => {
    const { client, calls } = createMockTwClient(attestorKp.publicKey());
    const rawBody = JSON.stringify({
      bountyId: "bounty-1",
      repoSlug: "rebel/buruu-demo-repo",
      prNumber: 1,
      commitSha: "1234567890abcdef",
      stage: "PROVE_BUG",
      testFilePath: "tests/bug.test.ts",
      testSha256: TEST_SHA_LOCKED,
      testResult: "FAIL",
    });

    const res = await processCiProofWebhook({
      rawBody,
      signatureHeader: "sha256=" + "0".repeat(64),
      deliveryId: "delivery-bad-sig-1",
      db,
      twClient: client,
      webhookSecret: WEBHOOK_SECRET,
      attestorSecret: attestorKp.secret(),
    });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("UNAUTHORIZED");
    expect(calls.length).toBe(0);

    const deliveries = await db.execute("SELECT COUNT(*) as c FROM webhook_deliveries");
    expect(Number(deliveries.rows[0].c)).toBe(0);
  });

  it("2. test_milestone2_blocks_tampered_test_sha256", async () => {
    const { client, calls } = createMockTwClient(attestorKp.publicKey());

    // First complete Milestone 1 (PROVE_BUG -> locks TEST_SHA_LOCKED)
    const m1Body = JSON.stringify({
      bountyId: "bounty-1",
      repoSlug: "rebel/buruu-demo-repo",
      prNumber: 1,
      commitSha: "1111111111111111",
      stage: "PROVE_BUG",
      testFilePath: "tests/bug.test.ts",
      testSha256: TEST_SHA_LOCKED,
      testResult: "FAIL",
    });
    const m1Res = await processCiProofWebhook({
      rawBody: m1Body,
      signatureHeader: computeWebhookSignature(m1Body, WEBHOOK_SECRET),
      deliveryId: "delivery-m1-ok",
      db,
      twClient: client,
      webhookSecret: WEBHOOK_SECRET,
      attestorSecret: attestorKp.secret(),
    });
    expect(m1Res.status).toBe(200);

    const callsAfterM1 = calls.length;

    // Now submit Milestone 2 (FIX_BUG) with TAMPERED testSha256
    const m2TamperedBody = JSON.stringify({
      bountyId: "bounty-1",
      repoSlug: "rebel/buruu-demo-repo",
      prNumber: 2,
      commitSha: "2222222222222222",
      stage: "FIX_BUG",
      testFilePath: "tests/bug.test.ts",
      testSha256: TEST_SHA_TAMPERED,
      testResult: "PASS",
    });
    const m2Res = await processCiProofWebhook({
      rawBody: m2TamperedBody,
      signatureHeader: computeWebhookSignature(m2TamperedBody, WEBHOOK_SECRET),
      deliveryId: "delivery-m2-tampered",
      db,
      twClient: client,
      webhookSecret: WEBHOOK_SECRET,
      attestorSecret: attestorKp.secret(),
    });

    expect(m2Res.status).toBe(422);
    expect(m2Res.body.code).toBe("TEST_HASH_MISMATCH");
    expect(calls.length).toBe(callsAfterM1);

    const bounty = await getBountyById(db, "bounty-1");
    expect(bounty?.status).toBe("M1_PAID");
    expect(bounty?.m2_step).toBe("PENDING");
  });

  it("3. test_duplicate_delivery_id_executes_payout_once", async () => {
    const { client, calls } = createMockTwClient(attestorKp.publicKey());
    const rawBody = JSON.stringify({
      bountyId: "bounty-1",
      repoSlug: "rebel/buruu-demo-repo",
      prNumber: 1,
      commitSha: "3333333333333333",
      stage: "PROVE_BUG",
      testFilePath: "tests/bug.test.ts",
      testSha256: TEST_SHA_LOCKED,
      testResult: "FAIL",
    });
    const sig = computeWebhookSignature(rawBody, WEBHOOK_SECRET);

    const first = await processCiProofWebhook({
      rawBody,
      signatureHeader: sig,
      deliveryId: "delivery-replay-1",
      db,
      twClient: client,
      webhookSecret: WEBHOOK_SECRET,
      attestorSecret: attestorKp.secret(),
    });
    expect(first.status).toBe(200);
    const callCountAfterFirst = calls.length;
    expect(callCountAfterFirst).toBe(6); // 3 prepare + 3 send-transaction

    const replay = await processCiProofWebhook({
      rawBody,
      signatureHeader: sig,
      deliveryId: "delivery-replay-1",
      db,
      twClient: client,
      webhookSecret: WEBHOOK_SECRET,
      attestorSecret: attestorKp.secret(),
    });
    expect(replay.status).toBe(409);
    expect(replay.body.code).toBe("DUPLICATE_DELIVERY");
    expect(calls.length).toBe(callCountAfterFirst);
  });

  it("4. test_v1_payload_and_exact_xdr_signing_invariants", async () => {
    // Reject SAC C... address in V1 trustline
    expect(() =>
      buildDeployMultiReleasePayload({
        bountyId: "bounty-1",
        title: "Test",
        description: "Desc",
        totalUsdc: 100,
        proverSplitPct: 20,
        fixerSplitPct: 80,
        maintainerAddress: maintainerKp.publicKey(),
        reviewerAddress: reviewerKp.publicKey(),
        developerAddress: developerKp.publicKey(),
        attestorAddress: attestorKp.publicKey(),
        trustlineAddress:
          "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA",
      })
    ).toThrow(/classic USDC issuer/i);

    // Valid V1 deploy payload checks
    const deployPayload = buildDeployMultiReleasePayload({
      bountyId: "bounty-1",
      title: "Test",
      description: "Desc",
      totalUsdc: 100,
      proverSplitPct: 20,
      fixerSplitPct: 80,
      maintainerAddress: maintainerKp.publicKey(),
      reviewerAddress: reviewerKp.publicKey(),
      developerAddress: developerKp.publicKey(),
      attestorAddress: attestorKp.publicKey(),
    });
    expect(deployPayload.trustline.address).toBe(USDC_TESTNET_ISSUER);
    expect(deployPayload.roles.disputeResolver).toBe(maintainerKp.publicKey());
    expect(deployPayload.roles.approver).toBe(attestorKp.publicKey());
    expect(deployPayload.milestones[0].amount + deployPayload.milestones[1].amount).toBe(100);

    // Exact V1 milestone payload shape check (string milestoneIndex, no newFlag on approve)
    const { client, calls } = createMockTwClient(attestorKp.publicKey());
    const rawBody = JSON.stringify({
      bountyId: "bounty-1",
      repoSlug: "rebel/buruu-demo-repo",
      prNumber: 1,
      commitSha: "4444444444444444",
      stage: "PROVE_BUG",
      testFilePath: "tests/bug.test.ts",
      testSha256: TEST_SHA_LOCKED,
      testResult: "FAIL",
    });
    const res = await processCiProofWebhook({
      rawBody,
      signatureHeader: computeWebhookSignature(rawBody, WEBHOOK_SECRET),
      deliveryId: "delivery-v1-check",
      db,
      twClient: client,
      webhookSecret: WEBHOOK_SECRET,
      attestorSecret: attestorKp.secret(),
    });
    expect(res.status).toBe(200);

    const statusCall = calls.find((c) =>
      c.url.includes("/change-milestone-status")
    );
    const approveCall = calls.find((c) => c.url.includes("/approve-milestone"));
    const releaseCall = calls.find((c) =>
      c.url.includes("/release-milestone-funds")
    );

    expect(typeof statusCall?.body?.milestoneIndex).toBe("string");
    expect(statusCall?.body?.milestoneIndex).toBe("0");
    expect(typeof statusCall?.body?.newEvidence).toBe("string");

    expect(typeof approveCall?.body?.milestoneIndex).toBe("string");
    expect(approveCall?.body?.newFlag).toBeUndefined();
    expect(approveCall?.body?.approved).toBeUndefined();
    expect(Object.keys(approveCall?.body ?? {}).sort()).toEqual([
      "approver",
      "contractId",
      "milestoneIndex",
    ]);

    expect(typeof releaseCall?.body?.milestoneIndex).toBe("string");

    // Exact XDR signing without re-simulation & deterministic txHash
    const unsignedXdr = makeUnsignedTestnetXdr(attestorKp.publicKey(), "999");
    const { signedXdr, txHash } = signExactXdr(unsignedXdr, attestorKp.secret());
    const parsedUnsigned = TransactionBuilder.fromXDR(unsignedXdr, Networks.TESTNET);
    const parsedSigned = TransactionBuilder.fromXDR(signedXdr, Networks.TESTNET);
    expect(Buffer.from(parsedSigned.hash()).toString("hex")).toBe(txHash);
    expect(Buffer.from(parsedSigned.hash()).toString("hex")).toBe(
      Buffer.from(parsedUnsigned.hash()).toString("hex")
    );
    expect(parsedSigned.signatures.length).toBe(1);
  });

  it("5. test_upstream_timeout_degrades_gracefully_and_preserves_checkpoint", async () => {
    // Stall on /release-milestone-funds after change-milestone-status & approve-milestone succeed
    const { client: stallingClient } = createMockTwClient(
      attestorKp.publicKey(),
      {
        timeoutMs: 80,
        hangOnPath: "/release-milestone-funds",
      }
    );

    const rawBody = JSON.stringify({
      bountyId: "bounty-1",
      repoSlug: "rebel/buruu-demo-repo",
      prNumber: 1,
      commitSha: "5555555555555555",
      stage: "PROVE_BUG",
      testFilePath: "tests/bug.test.ts",
      testSha256: TEST_SHA_LOCKED,
      testResult: "FAIL",
    });

    const timeoutRes = await processCiProofWebhook({
      rawBody,
      signatureHeader: computeWebhookSignature(rawBody, WEBHOOK_SECRET),
      deliveryId: "delivery-timeout-1",
      db,
      twClient: stallingClient,
      webhookSecret: WEBHOOK_SECRET,
      attestorSecret: attestorKp.secret(),
    });

    expect(timeoutRes.status).toBe(504);
    expect(timeoutRes.body.code).toBe("UPSTREAM_TIMEOUT");
    expect(timeoutRes.body.lastCheckpoint).toBe("APPROVED");

    const afterTimeout = await getBountyById(db, "bounty-1");
    expect(afterTimeout?.status).toBe("FUNDED");
    expect(afterTimeout?.m1_step).toBe("APPROVED");
    expect(afterTimeout?.m1_release_tx_hash).toBeNull();

    // Retry with healthy client on new delivery ID -> resumes from APPROVED (only calls release + send-tx)
    const { client: healthyClient, calls: retryCalls } = createMockTwClient(
      attestorKp.publicKey()
    );
    const retryRes = await processCiProofWebhook({
      rawBody,
      signatureHeader: computeWebhookSignature(rawBody, WEBHOOK_SECRET),
      deliveryId: "delivery-timeout-retry-2",
      db,
      twClient: healthyClient,
      webhookSecret: WEBHOOK_SECRET,
      attestorSecret: attestorKp.secret(),
    });

    expect(retryRes.status).toBe(200);
    expect(retryCalls.some((c) => c.url.includes("/change-milestone-status"))).toBe(
      false
    );
    expect(retryCalls.some((c) => c.url.includes("/approve-milestone"))).toBe(
      false
    );
    expect(
      retryCalls.some((c) => c.url.includes("/release-milestone-funds"))
    ).toBe(true);

    const afterRetry = await getBountyById(db, "bounty-1");
    expect(afterRetry?.status).toBe("M1_PAID");
    expect(afterRetry?.m1_step).toBe("RELEASED");
    expect(afterRetry?.m1_release_tx_hash).toBeTruthy();
  });

  it("6. test_concurrent_prove_bug_deliveries_only_execute_once", async () => {
    const { client, calls } = createMockTwClient(attestorKp.publicKey(), {
      delayMs: 30,
    });

    const rawBody = JSON.stringify({
      bountyId: "bounty-1",
      repoSlug: "rebel/buruu-demo-repo",
      prNumber: 1,
      commitSha: "6666666666666666",
      stage: "PROVE_BUG",
      testFilePath: "tests/bug.test.ts",
      testSha256: TEST_SHA_LOCKED,
      testResult: "FAIL",
    });
    const sig = computeWebhookSignature(rawBody, WEBHOOK_SECRET);

    const [resA, resB] = await Promise.all([
      processCiProofWebhook({
        rawBody,
        signatureHeader: sig,
        deliveryId: "gh-49579840095-1",
        db,
        twClient: client,
        webhookSecret: WEBHOOK_SECRET,
        attestorSecret: attestorKp.secret(),
      }),
      processCiProofWebhook({
        rawBody,
        signatureHeader: sig,
        deliveryId: "gh-49579837424-1",
        db,
        twClient: client,
        webhookSecret: WEBHOOK_SECRET,
        attestorSecret: attestorKp.secret(),
      }),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const loser = resA.status === 409 ? resA : resB;
    expect(["CONCURRENT_PROCESSING", "MILESTONE_ALREADY_CLAIMED"]).toContain(
      loser.body.code
    );

    // Exactly 6 calls (3 prepare + 3 send-transaction), never 12
    expect(calls.length).toBe(6);

    const deliveries = await listDeliveriesByBountyId(db, "bounty-1");
    expect(deliveries.length).toBe(2);
    expect(deliveries.map((d) => d.outcome).sort()).toEqual([
      "ACCEPTED",
      "REJECTED",
    ]);

    const bounty = await getBountyById(db, "bounty-1");
    expect(bounty?.status).toBe("M1_PAID");
    expect(bounty?.m1_step).toBe("RELEASED");
    expect(bounty?.m1_release_tx_hash).toBeTruthy();
  });
});
