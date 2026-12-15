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
import { claimDeliveryId, getBountyById } from "@/lib/db/bounties";
import {
  checkUsdcTrustline,
  formatStroopsToUsdc,
} from "@/lib/stellar/trustline";
import {
  createBountyService,
  getBountyWithEscrowService,
  prepareDeployService,
  prepareFundService,
  submitDeployService,
  submitFundService,
} from "@/lib/bounties/service";
import { TrustlessWorkClient } from "@/lib/trustless-work/client";
import { USDC_TESTNET_ISSUER } from "@/lib/constants";

function buildSignedTestnetXdr(kp: Keypair, seq = "200"): string {
  const account = new Account(kp.publicKey(), seq);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(Operation.manageData({ name: "buruu_lifecycle", value: "ok" }))
    .setTimeout(30)
    .build();
  tx.sign(kp);
  return tx.toXDR();
}

describe("Module 2: Stellar trustline checker & bounty lifecycle services", () => {
  let db: Client;
  let maintainerKp: Keypair;
  let reviewerKp: Keypair;
  let developerKp: Keypair;
  let attestorKp: Keypair;

  beforeEach(async () => {
    db = createDbClient(":memory:");
    await initSchema(db);
    maintainerKp = Keypair.random();
    reviewerKp = Keypair.random();
    developerKp = Keypair.random();
    attestorKp = Keypair.random();
  });

  it("formats stroops to human-readable USDC cleanly", () => {
    expect(formatStroopsToUsdc("1000000000")).toBe("100");
    expect(formatStroopsToUsdc("255000000")).toBe("25.5");
    expect(formatStroopsToUsdc("0")).toBe("0");
  });

  it("checkUsdcTrustline reads authorized balance from Stellar RPC", async () => {
    const res = await checkUsdcTrustline(maintainerKp.publicKey(), {
      rpcServer: {
        getAssetBalance: async () => ({
          latestLedger: 123456,
          balanceEntry: {
            amount: "500000000",
            authorized: true,
            clawback: false,
          },
        }),
      },
    });

    expect(res.hasTrustline).toBe(true);
    expect(res.authorized).toBe(true);
    expect(res.balanceUsdc).toBe("50");
    expect(res.source).toBe("rpc");
  });

  it("checkUsdcTrustline falls back to Horizon when Stellar RPC fails", async () => {
    const res = await checkUsdcTrustline(reviewerKp.publicKey(), {
      rpcServer: {
        getAssetBalance: async () => {
          throw new Error("RPC timeout");
        },
      },
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            balances: [
              {
                asset_code: "USDC",
                asset_issuer: USDC_TESTNET_ISSUER,
                balance: "12.5000000",
                is_authorized: true,
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        ),
    });

    expect(res.hasTrustline).toBe(true);
    expect(res.authorized).toBe(true);
    expect(res.balanceUsdc).toBe("12.5000000");
    expect(res.source).toBe("horizon");
  });

  it("createBountyService rejects invalid split and missing USDC trustline", async () => {
    const badSplit = await createBountyService({
      db,
      skipTrustlineCheck: true,
      input: {
        repoSlug: "rebel/buruu-demo-repo",
        issueNumber: 1,
        title: "Fix discount",
        description: "Negative discount bug",
        totalUsdc: 50,
        proverSplitPct: 30,
        fixerSplitPct: 80,
        maintainerAddress: maintainerKp.publicKey(),
        reviewerAddress: reviewerKp.publicKey(),
        developerAddress: developerKp.publicKey(),
      },
    });
    expect(badSplit.status).toBe(400);

    const missingTrustline = await createBountyService({
      db,
      trustlineChecker: async (address) => ({
        address,
        hasTrustline: address !== developerKp.publicKey(),
        authorized: address !== developerKp.publicKey(),
        balanceUsdc: "10",
        source: "rpc",
      }),
      input: {
        repoSlug: "rebel/buruu-demo-repo",
        issueNumber: 1,
        title: "Fix discount",
        description: "Negative discount bug",
        totalUsdc: 50,
        proverSplitPct: 20,
        fixerSplitPct: 80,
        maintainerAddress: maintainerKp.publicKey(),
        reviewerAddress: reviewerKp.publicKey(),
        developerAddress: developerKp.publicKey(),
      },
    });
    expect(missingTrustline.status).toBe(422);
    expect(missingTrustline.body.code).toBe("MISSING_USDC_TRUSTLINE");
    expect(missingTrustline.body.missingAddresses).toEqual([
      developerKp.publicKey(),
    ]);
  });

  it("runs full DRAFT -> DEPLOYED_UNFUNDED -> FUNDED lifecycle and blocks unauthorized signers", async () => {
    const created = await createBountyService({
      db,
      skipTrustlineCheck: true,
      input: {
        repoSlug: "rebel/buruu-demo-repo",
        issueNumber: 1,
        title: "Fix bulk discount bug",
        description: "applyBulkDiscount returns negative values for qty=120",
        totalUsdc: 100,
        proverSplitPct: 20,
        fixerSplitPct: 80,
        maintainerAddress: maintainerKp.publicKey(),
        reviewerAddress: reviewerKp.publicKey(),
        developerAddress: developerKp.publicKey(),
      },
    });
    expect(created.status).toBe(201);
    const bountyId = (created.body.bounty as { id: string }).id;

    const deployXdr = buildSignedTestnetXdr(maintainerKp, "201");
    const fundXdr = buildSignedTestnetXdr(maintainerKp, "202");

    const twClient = new TrustlessWorkClient({
      apiKey: "test-v1-key",
      fetchImpl: async (input) => {
        const url = String(input);
        if (url.includes("/deployer/multi-release")) {
          return new Response(
            JSON.stringify({ status: "SUCCESS", unsignedTransaction: deployXdr }),
            { status: 201 }
          );
        }
        if (url.includes("/escrow/multi-release/fund-escrow")) {
          return new Response(
            JSON.stringify({ status: "SUCCESS", unsignedTransaction: fundXdr }),
            { status: 201 }
          );
        }
        if (url.includes("/helper/send-transaction")) {
          return new Response(
            JSON.stringify({
              status: "SUCCESS",
              message: "ok",
              contractId: "CESCROWTESTNET123456",
            }),
            { status: 200 }
          );
        }
        if (url.includes("/helper/get-escrow-by-contract-ids")) {
          return new Response(
            JSON.stringify([
              { contractId: "CESCROWTESTNET123456", balance: 100, isActive: true },
            ]),
            { status: 200 }
          );
        }
        return new Response("not found", { status: 404 });
      },
    });

    // Reject non-maintainer signer on deploy prepare
    const forbiddenDeploy = await prepareDeployService({
      bountyId,
      signer: reviewerKp.publicKey(),
      db,
      twClient,
      attestorSecret: attestorKp.secret(),
    });
    expect(forbiddenDeploy.status).toBe(403);
    expect(forbiddenDeploy.body.code).toBe("FORBIDDEN_SIGNER");

    // Maintainer deploy prepare + submit
    const prepDeploy = await prepareDeployService({
      bountyId,
      signer: maintainerKp.publicKey(),
      db,
      twClient,
      attestorSecret: attestorKp.secret(),
    });
    expect(prepDeploy.status).toBe(200);
    expect(prepDeploy.body.unsignedTransaction).toBe(deployXdr);

    const subDeploy = await submitDeployService({
      bountyId,
      signedXdr: deployXdr,
      db,
      twClient,
    });
    expect(subDeploy.status).toBe(200);
    expect(subDeploy.body.contractId).toBe("CESCROWTESTNET123456");
    expect(typeof subDeploy.body.txHash).toBe("string");

    const afterDeploy = await getBountyById(db, bountyId);
    expect(afterDeploy?.status).toBe("DEPLOYED_UNFUNDED");

    // Maintainer fund prepare + submit
    const prepFund = await prepareFundService({
      bountyId,
      signer: maintainerKp.publicKey(),
      db,
      twClient,
    });
    expect(prepFund.status).toBe(200);

    const subFund = await submitFundService({
      bountyId,
      signedXdr: fundXdr,
      db,
      twClient,
    });
    expect(subFund.status).toBe(200);
    expect(typeof subFund.body.txHash).toBe("string");

    const detail = await getBountyWithEscrowService({
      id: bountyId,
      db,
      twClient,
    });
    expect(detail.status).toBe(200);
    expect((detail.body.bounty as { status: string }).status).toBe("FUNDED");
    expect((detail.body.escrowState as { balance: number }).balance).toBe(100);
    expect(detail.body.escrowSyncStatus).toBe("live");
    expect(detail.body.deliveries).toEqual([]);

    // Record a CI delivery and simulate indexer failure -> escrowSyncStatus = "unavailable"
    await claimDeliveryId(db, {
      deliveryId: "del-audit-1",
      bountyId,
      stage: "PROVE_BUG",
      prNumber: 12,
      commitSha: "abc1234",
      testFilePath: "tests/discount.test.ts",
      testSha256: "a".repeat(64),
      testResult: "FAIL",
      outcome: "ACCEPTED",
    });

    const detailUnavailable = await getBountyWithEscrowService({
      id: bountyId,
      db,
      twClient: undefined,
    });
    expect(detailUnavailable.status).toBe(200);
    expect(detailUnavailable.body.escrowSyncStatus).toBe("unavailable");
    expect(detailUnavailable.body.escrowState).toBeNull();
    expect(
      (detailUnavailable.body.deliveries as Array<{ delivery_id: string }>).length
    ).toBe(1);
    expect(
      (detailUnavailable.body.deliveries as Array<{ delivery_id: string }>)[0]
        .delivery_id
    ).toBe("del-audit-1");
  });
});
