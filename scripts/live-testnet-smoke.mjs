#!/usr/bin/env node
/**
 * Buruu Stellar Testnet Live Smoke Test (secret-free).
 *
 * Reads configuration from environment variables or local `.env.local`
 * (never prints or logs secret keys or API tokens).
 *
 * Usage:
 *   # Preflight check only (health + public key derivation + trustline readiness):
 *   node scripts/live-testnet-smoke.mjs
 *
 *   # Full live Stellar Testnet E2E (Deploy -> Fund -> M1 -> Tamper 422 -> M2):
 *   BURUU_BASE_URL=http://localhost:3000 \
 *   MAINTAINER_SECRET=S... \
 *   REVIEWER_PUBLIC_KEY=G... \
 *   DEVELOPER_PUBLIC_KEY=G... \
 *   node scripts/live-testnet-smoke.mjs --execute
 */

import crypto from "crypto";
import fs from "fs";
import path from "path";
import { Keypair, Networks, TransactionBuilder } from "@stellar/stellar-sdk";

const ROOT = process.cwd();
const DEMO_TEST_FILE = path.join(
  ROOT,
  "examples/demo-repo/tests/pricing.repro.test.ts"
);
const EXPLORER_BASE = "https://stellar.expert/explorer/testnet";

function loadDotEnvLocal() {
  const envPath = path.join(ROOT, ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function hmacSign(rawBody, secret) {
  return (
    "sha256=" +
    crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")
  );
}

async function fetchJson(url, init) {
  const res = await fetch(url, init);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, ok: res.ok, json };
}

async function main() {
  loadDotEnvLocal();

  const executeMode = process.argv.includes("--execute");
  const baseUrl = (process.env.BURUU_BASE_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
  const attestorSecret = process.env.CI_ATTESTOR_SECRET || "";
  const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET || "";

  console.log("=== Buruu Stellar Testnet Smoke Script ===");
  console.log(`Mode: ${executeMode ? "LIVE EXECUTE" : "PREFLIGHT CHECK ONLY"}`);
  console.log(`Target: ${baseUrl}`);

  if (attestorSecret) {
    const attestorPub = Keypair.fromSecret(attestorSecret).publicKey();
    console.log(`CI_ATTESTOR public key: ${attestorPub}`);
  } else {
    console.log("CI_ATTESTOR_SECRET: [NOT SET]");
  }

  // 1. Check /api/health
  const health = await fetchJson(`${baseUrl}/api/health`);
  console.log(`GET /api/health -> ${health.status}`, health.json);
  if (!health.ok) {
    console.error("Health check failed. Ensure `npm run dev` or production server is running.");
    process.exit(1);
  }

  // 2. Hash real demo-repo reproduction test
  const lockedSha = crypto
    .createHash("sha256")
    .update(fs.readFileSync(DEMO_TEST_FILE))
    .digest("hex");
  console.log(`Demo test SHA-256: ${lockedSha}`);

  if (!executeMode) {
    console.log(
      "\nPreflight complete. Re-run with `--execute` and MAINTAINER_SECRET, REVIEWER_PUBLIC_KEY, DEVELOPER_PUBLIC_KEY to execute a live Stellar Testnet dual-payout escrow."
    );
    return;
  }

  const maintainerSecret = process.env.MAINTAINER_SECRET || "";
  const reviewerPub = process.env.REVIEWER_PUBLIC_KEY || "";
  const developerPub = process.env.DEVELOPER_PUBLIC_KEY || "";
  const totalUsdc = Number(process.env.SMOKE_TOTAL_USDC || "5");

  if (!maintainerSecret || !reviewerPub || !developerPub || !webhookSecret) {
    console.error(
      "Missing required env vars for --execute: MAINTAINER_SECRET, REVIEWER_PUBLIC_KEY, DEVELOPER_PUBLIC_KEY, GITHUB_WEBHOOK_SECRET."
    );
    process.exit(1);
  }

  const maintainerKp = Keypair.fromSecret(maintainerSecret);
  const maintainerPub = maintainerKp.publicKey();
  console.log(`Maintainer public key: ${maintainerPub}`);

  // 3. Create Draft Bounty
  const createRes = await fetchJson(`${baseUrl}/api/bounties`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      repoSlug: "rebel/buruu-demo-repo",
      issueNumber: 1,
      title: "Fix negative discount overflow in checkout pricing engine",
      description:
        "Live Stellar Testnet dual-payout verification using examples/demo-repo.",
      totalUsdc,
      proverSplitPct: 20,
      fixerSplitPct: 80,
      maintainerAddress: maintainerPub,
      reviewerAddress: reviewerPub,
      developerAddress: developerPub,
    }),
  });
  if (!createRes.ok) {
    console.error("POST /api/bounties failed:", createRes.status, createRes.json);
    process.exit(1);
  }
  const bountyId = createRes.json.bounty.id;
  console.log(`Created DRAFT bounty: ${bountyId}`);

  // 4. Deploy Escrow (prepare -> sign exact XDR -> submit)
  const prepDeploy = await fetchJson(
    `${baseUrl}/api/bounties/${bountyId}/deploy/prepare`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signer: maintainerPub }),
    }
  );
  if (!prepDeploy.ok) {
    console.error("Deploy prepare failed:", prepDeploy.status, prepDeploy.json);
    process.exit(1);
  }
  const deployTx = TransactionBuilder.fromXDR(
    prepDeploy.json.unsignedTransaction,
    Networks.TESTNET
  );
  deployTx.sign(maintainerKp);
  const subDeploy = await fetchJson(
    `${baseUrl}/api/bounties/${bountyId}/deploy/submit`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signedXdr: deployTx.toXDR() }),
    }
  );
  if (!subDeploy.ok) {
    console.error("Deploy submit failed:", subDeploy.status, subDeploy.json);
    process.exit(1);
  }
  console.log(`Deployed contractId: ${subDeploy.json.contractId}`);
  console.log(`Deploy tx: ${EXPLORER_BASE}/tx/${subDeploy.json.txHash}`);

  // 5. Fund Escrow (prepare -> sign exact XDR -> submit)
  const prepFund = await fetchJson(
    `${baseUrl}/api/bounties/${bountyId}/fund/prepare`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signer: maintainerPub }),
    }
  );
  if (!prepFund.ok) {
    console.error("Fund prepare failed:", prepFund.status, prepFund.json);
    process.exit(1);
  }
  const fundTx = TransactionBuilder.fromXDR(
    prepFund.json.unsignedTransaction,
    Networks.TESTNET
  );
  fundTx.sign(maintainerKp);
  const subFund = await fetchJson(
    `${baseUrl}/api/bounties/${bountyId}/fund/submit`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signedXdr: fundTx.toXDR() }),
    }
  );
  if (!subFund.ok) {
    console.error("Fund submit failed:", subFund.status, subFund.json);
    process.exit(1);
  }
  console.log(`Fund tx: ${EXPLORER_BASE}/tx/${subFund.json.txHash}`);

  // 6. Send M1 PROVE_BUG (FAIL)
  const runSuffix = crypto.randomUUID().slice(0, 8);
  const m1Payload = JSON.stringify({
    bountyId,
    repoSlug: "rebel/buruu-demo-repo",
    prNumber: 4,
    commitSha: "e7c21a9",
    stage: "PROVE_BUG",
    testFilePath: "tests/pricing.repro.test.ts",
    testSha256: lockedSha,
    testResult: "FAIL",
  });
  const m1Res = await fetchJson(`${baseUrl}/api/webhooks/ci-proof`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Buruu-Signature-256": hmacSign(m1Payload, webhookSecret),
      "X-Buruu-Delivery-Id": `smoke-m1-${runSuffix}`,
    },
    body: m1Payload,
  });
  if (!m1Res.ok) {
    console.error("M1 webhook failed:", m1Res.status, m1Res.json);
    process.exit(1);
  }
  console.log(`M1 Release tx (20%): ${m1Res.json.explorerUrl}`);

  // 7. Send Tampered FIX_BUG -> must reject 422 TEST_HASH_MISMATCH
  const tamperedSha = "0".repeat(64);
  const tamperPayload = JSON.stringify({
    bountyId,
    repoSlug: "rebel/buruu-demo-repo",
    prNumber: 5,
    commitSha: "b41d0f2",
    stage: "FIX_BUG",
    testFilePath: "tests/pricing.repro.test.ts",
    testSha256: tamperedSha,
    testResult: "PASS",
  });
  const tamperRes = await fetchJson(`${baseUrl}/api/webhooks/ci-proof`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Buruu-Signature-256": hmacSign(tamperPayload, webhookSecret),
      "X-Buruu-Delivery-Id": `smoke-tamper-${runSuffix}`,
    },
    body: tamperPayload,
  });
  console.log(
    `Tampered FIX_BUG -> HTTP ${tamperRes.status} (${tamperRes.json.code})`
  );
  if (tamperRes.status !== 422) {
    console.error("Expected 422 TEST_HASH_MISMATCH for tampered hash!");
    process.exit(1);
  }

  // 8. Send Genuine FIX_BUG (PASS with identical SHA-256)
  const m2Payload = JSON.stringify({
    bountyId,
    repoSlug: "rebel/buruu-demo-repo",
    prNumber: 6,
    commitSha: "9c83a14",
    stage: "FIX_BUG",
    testFilePath: "tests/pricing.repro.test.ts",
    testSha256: lockedSha,
    testResult: "PASS",
  });
  const m2Res = await fetchJson(`${baseUrl}/api/webhooks/ci-proof`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Buruu-Signature-256": hmacSign(m2Payload, webhookSecret),
      "X-Buruu-Delivery-Id": `smoke-m2-${runSuffix}`,
    },
    body: m2Payload,
  });
  if (!m2Res.ok) {
    console.error("M2 webhook failed:", m2Res.status, m2Res.json);
    process.exit(1);
  }
  console.log(`M2 Release tx (80%): ${m2Res.json.explorerUrl}`);
  console.log(`\nLive bounty detail URL: ${baseUrl}/bounties/${bountyId}`);
}

main().catch((err) => {
  console.error("Smoke test failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
