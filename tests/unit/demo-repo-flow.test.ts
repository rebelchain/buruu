import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { spawnSync } from "child_process";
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
import { processCiProofWebhook } from "@/lib/ci-verifier/attestor";
import { computeWebhookSignature } from "@/lib/ci-verifier/hmac";
import { TrustlessWorkClient } from "@/lib/trustless-work/client";

const DEMO_REPO_DIR = path.resolve(process.cwd(), "examples/demo-repo");
const REL_TEST_PATH = "tests/pricing.repro.test.ts";

function sha256File(filePath: string): string {
  const content = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(content).digest("hex");
}

function runNodeTest(cwd: string): "PASS" | "FAIL" {
  const res = spawnSync(process.execPath, ["--test", REL_TEST_PATH], {
    cwd,
    encoding: "utf8",
  });
  return res.status === 0 ? "PASS" : "FAIL";
}

function buildUnsignedTestnetXdr(publicKey: string, seq: string): string {
  const account = new Account(publicKey, seq);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.manageData({ name: "buruu_demo_e2e", value: "ok" }))
    .setTimeout(30)
    .build();
  return tx.toXDR();
}

describe("Demo repo deterministic M1 -> Tamper 422 -> M2 flow", () => {
  let db: Client;
  let maintainerKp: Keypair;
  let reviewerKp: Keypair;
  let developerKp: Keypair;
  let attestorKp: Keypair;
  let twClient: TrustlessWorkClient;
  const webhookSecret = "buruu-demo-repo-local-test-secret";

  beforeEach(async () => {
    db = createDbClient(":memory:");
    await initSchema(db);
    maintainerKp = Keypair.random();
    reviewerKp = Keypair.random();
    developerKp = Keypair.random();
    attestorKp = Keypair.random();

    let seq = 500;
    twClient = new TrustlessWorkClient({
      apiKey: "test-key",
      fetchImpl: async (input) => {
        const url = String(input);
        if (url.endsWith("/helper/send-transaction")) {
          return new Response(
            JSON.stringify({ status: "SUCCESS", message: "ok" }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        seq += 1;
        return new Response(
          JSON.stringify({
            status: "SUCCESS",
            unsignedTransaction: buildUnsignedTestnetXdr(
              attestorKp.publicKey(),
              String(seq)
            ),
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      },
    });
  });

  it("proves M1 FAIL lock, rejects tampered M2 test with 422, and releases M2 on unmodified PASS", async () => {
    const bountyId = "demo-repo-e2e-1";
    await createBounty(db, {
      id: bountyId,
      repo_slug: "rebel/buruu-demo-repo",
      issue_number: 1,
      title: "Fix negative discount overflow",
      description: "Clamp discount percentage above 100%",
      total_usdc: 100,
      prover_split_pct: 20,
      fixer_split_pct: 80,
      maintainer_address: maintainerKp.publicKey(),
      reviewer_address: reviewerKp.publicKey(),
      developer_address: developerKp.publicKey(),
    });
    await markBountyDeployed(db, bountyId, "CDEMOCONTRACT123", "deploytx1");
    await markBountyFunded(db, bountyId, "fundtx1");

    // 1. M1 (PROVE_BUG): run the actual buggy examples/demo-repo test -> must FAIL
    const m1Result = runNodeTest(DEMO_REPO_DIR);
    expect(m1Result).toBe("FAIL");
    const lockedSha = sha256File(path.join(DEMO_REPO_DIR, REL_TEST_PATH));
    expect(lockedSha).toMatch(/^[0-9a-f]{64}$/);

    const m1Body = JSON.stringify({
      bountyId,
      repoSlug: "rebel/buruu-demo-repo",
      prNumber: 4,
      commitSha: "e7c21a9",
      stage: "PROVE_BUG",
      testFilePath: REL_TEST_PATH,
      testSha256: lockedSha,
      testResult: m1Result,
    });

    const m1Res = await processCiProofWebhook({
      rawBody: m1Body,
      signatureHeader: computeWebhookSignature(m1Body, webhookSecret),
      deliveryId: "gh-demo-m1",
      db,
      twClient,
      webhookSecret,
      attestorSecret: attestorKp.secret(),
    });

    expect(m1Res.status).toBe(200);
    expect(m1Res.body.milestoneIndex).toBe(0);
    expect(m1Res.body.lockedTestSha256).toBe(lockedSha);

    const afterM1 = await getBountyById(db, bountyId);
    expect(afterM1?.status).toBe("M1_PAID");
    expect(afterM1?.locked_test_sha256).toBe(lockedSha);
    expect(afterM1?.m1_step).toBe("RELEASED");

    // 2. Tampered M2 (FIX_BUG): alter the test file so it passes without fixing pricing.ts -> 422
    const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), "buruu-demo-"));
    try {
      const tamperedDir = path.join(tmpBase, "tampered");
      fs.cpSync(DEMO_REPO_DIR, tamperedDir, { recursive: true });
      const tamperedTestPath = path.join(tamperedDir, REL_TEST_PATH);
      const originalTest = fs.readFileSync(tamperedTestPath, "utf8");
      fs.writeFileSync(
        tamperedTestPath,
        originalTest.replace("calculateTotal(100, 150), 0", "calculateTotal(100, 150), -50")
      );

      const tamperedResult = runNodeTest(tamperedDir);
      expect(tamperedResult).toBe("PASS");
      const tamperedSha = sha256File(tamperedTestPath);
      expect(tamperedSha).not.toBe(lockedSha);

      const tamperBody = JSON.stringify({
        bountyId,
        repoSlug: "rebel/buruu-demo-repo",
        prNumber: 5,
        commitSha: "b41d0f2",
        stage: "FIX_BUG",
        testFilePath: REL_TEST_PATH,
        testSha256: tamperedSha,
        testResult: tamperedResult,
      });

      const tamperRes = await processCiProofWebhook({
        rawBody: tamperBody,
        signatureHeader: computeWebhookSignature(tamperBody, webhookSecret),
        deliveryId: "gh-demo-tamper",
        db,
        twClient,
        webhookSecret,
        attestorSecret: attestorKp.secret(),
      });

      expect(tamperRes.status).toBe(422);
      expect(tamperRes.body.code).toBe("TEST_HASH_MISMATCH");

      // 3. Genuine M2 (FIX_BUG): fix src/pricing.ts while keeping tests/pricing.repro.test.ts untouched
      const fixedDir = path.join(tmpBase, "fixed");
      fs.cpSync(DEMO_REPO_DIR, fixedDir, { recursive: true });
      const fixedPricingPath = path.join(fixedDir, "src/pricing.ts");
      const buggyPricing = fs.readFileSync(fixedPricingPath, "utf8");
      fs.writeFileSync(
        fixedPricingPath,
        buggyPricing.replace(
          "const discounted = subtotal - (subtotal * discountPct) / 100;",
          "const clamped = Math.min(discountPct, 100);\n  const discounted = subtotal - (subtotal * clamped) / 100;"
        )
      );

      const fixedResult = runNodeTest(fixedDir);
      expect(fixedResult).toBe("PASS");
      const fixedSha = sha256File(path.join(fixedDir, REL_TEST_PATH));
      expect(fixedSha).toBe(lockedSha);

      const m2Body = JSON.stringify({
        bountyId,
        repoSlug: "rebel/buruu-demo-repo",
        prNumber: 6,
        commitSha: "9c83a14",
        stage: "FIX_BUG",
        testFilePath: REL_TEST_PATH,
        testSha256: fixedSha,
        testResult: fixedResult,
      });

      const m2Res = await processCiProofWebhook({
        rawBody: m2Body,
        signatureHeader: computeWebhookSignature(m2Body, webhookSecret),
        deliveryId: "gh-demo-m2",
        db,
        twClient,
        webhookSecret,
        attestorSecret: attestorKp.secret(),
      });

      expect(m2Res.status).toBe(200);
      expect(m2Res.body.milestoneIndex).toBe(1);

      const completed = await getBountyById(db, bountyId);
      expect(completed?.status).toBe("COMPLETED");
      expect(completed?.m2_step).toBe("RELEASED");

      const deliveries = await listDeliveriesByBountyId(db, bountyId);
      expect(deliveries.map((d) => `${d.stage}:${d.outcome}`)).toEqual([
        "PROVE_BUG:ACCEPTED",
        "FIX_BUG:REJECTED",
        "FIX_BUG:ACCEPTED",
      ]);
    } finally {
      fs.rmSync(tmpBase, { recursive: true, force: true });
    }
  });
});
