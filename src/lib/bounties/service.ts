import crypto from "crypto";
import { Keypair } from "@stellar/stellar-sdk";
import { z } from "zod";
import type { Client } from "@libsql/client";
import { explorerContractUrl, explorerTxUrl } from "@/lib/constants";
import {
  createBounty,
  getBountyById,
  listDeliveriesByBountyId,
  markBountyDeployed,
  markBountyFunded,
  type BountyRecord,
} from "@/lib/db/bounties";
import {
  buildDeployMultiReleasePayload,
  TrustlessWorkClient,
} from "@/lib/trustless-work/client";
import { deriveTxHashFromSignedXdr } from "@/lib/ci-verifier/attestor";
import {
  checkUsdcTrustline,
  isValidStellarPublicKey,
  type TrustlineCheckResult,
} from "@/lib/stellar/trustline";

export const createBountySchema = z
  .object({
    repoSlug: z
      .string()
      .trim()
      .min(3)
      .max(100)
      .regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/, "repoSlug must be owner/repo"),
    issueNumber: z.number().int().positive().max(1_000_000_000),
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().min(3).max(2000),
    totalUsdc: z.number().finite().positive().max(1_000_000),
    proverSplitPct: z.number().int().min(1).max(99).default(20),
    fixerSplitPct: z.number().int().min(1).max(99).default(80),
    maintainerAddress: z
      .string()
      .refine(isValidStellarPublicKey, "Invalid maintainer Stellar G... address"),
    reviewerAddress: z
      .string()
      .refine(isValidStellarPublicKey, "Invalid reviewer Stellar G... address"),
    developerAddress: z
      .string()
      .refine(isValidStellarPublicKey, "Invalid developer Stellar G... address"),
  })
  .refine((d) => d.proverSplitPct + d.fixerSplitPct === 100, {
    message: "proverSplitPct + fixerSplitPct must equal 100",
    path: ["proverSplitPct"],
  });

export interface ServiceResult<T = Record<string, unknown>> {
  status: number;
  body: T;
}

export async function createBountyService(params: {
  input: unknown;
  db: Client;
  trustlineChecker?: (address: string) => Promise<TrustlineCheckResult>;
  skipTrustlineCheck?: boolean;
}): Promise<ServiceResult> {
  const parsed = createBountySchema.safeParse(params.input);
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

  const data = parsed.data;

  if (!params.skipTrustlineCheck) {
    const checker = params.trustlineChecker ?? ((addr) => checkUsdcTrustline(addr));
    const uniqueAddresses = Array.from(
      new Set([
        data.maintainerAddress,
        data.reviewerAddress,
        data.developerAddress,
      ])
    );

    const results = await Promise.all(uniqueAddresses.map((addr) => checker(addr)));
    const missing = results.filter((r) => !r.hasTrustline || !r.authorized);
    if (missing.length > 0) {
      return {
        status: 422,
        body: {
          ok: false,
          code: "MISSING_USDC_TRUSTLINE",
          error: `Accounts missing authorized Testnet USDC trustline: ${missing
            .map((m) => m.address)
            .join(", ")}`,
          missingAddresses: missing.map((m) => m.address),
        },
      };
    }
  }

  const bounty = await createBounty(params.db, {
    id: crypto.randomUUID(),
    repo_slug: data.repoSlug,
    issue_number: data.issueNumber,
    title: data.title,
    description: data.description,
    total_usdc: data.totalUsdc,
    prover_split_pct: data.proverSplitPct,
    fixer_split_pct: data.fixerSplitPct,
    maintainer_address: data.maintainerAddress,
    reviewer_address: data.reviewerAddress,
    developer_address: data.developerAddress,
  });

  return { status: 201, body: { ok: true, bounty } };
}

export type EscrowSyncStatus = "live" | "unavailable" | "not_deployed";

export async function getBountyWithEscrowService(params: {
  id: string;
  db: Client;
  twClient?: TrustlessWorkClient;
}): Promise<ServiceResult> {
  const bounty = await getBountyById(params.db, params.id);
  if (!bounty) {
    return {
      status: 404,
      body: { ok: false, code: "BOUNTY_NOT_FOUND", error: "Bounty not found" },
    };
  }

  const deliveries = await listDeliveriesByBountyId(params.db, bounty.id);

  let escrowState: Record<string, unknown> | null = null;
  let escrowSyncStatus: EscrowSyncStatus = "not_deployed";

  if (bounty.contract_id) {
    if (!params.twClient) {
      escrowSyncStatus = "unavailable";
    } else {
      try {
        escrowState = await params.twClient.getEscrowByContractId(
          bounty.contract_id,
          bounty.maintainer_address
        );
        escrowSyncStatus = escrowState ? "live" : "unavailable";
      } catch {
        escrowState = null;
        escrowSyncStatus = "unavailable";
      }
    }
  }

  return {
    status: 200,
    body: {
      ok: true,
      bounty,
      deliveries,
      escrowState,
      escrowSyncStatus,
      cachedAt: new Date().toISOString(),
    },
  };
}

export async function prepareDeployService(params: {
  bountyId: string;
  signer: string;
  db: Client;
  twClient: TrustlessWorkClient;
  attestorSecret: string;
}): Promise<ServiceResult> {
  const bounty = await getBountyById(params.db, params.bountyId);
  if (!bounty) {
    return {
      status: 404,
      body: { ok: false, code: "BOUNTY_NOT_FOUND", error: "Bounty not found" },
    };
  }
  if (bounty.maintainer_address !== params.signer) {
    return {
      status: 403,
      body: {
        ok: false,
        code: "FORBIDDEN_SIGNER",
        error: "Only the bounty maintainer can deploy this escrow",
      },
    };
  }
  if (bounty.status !== "DRAFT") {
    return {
      status: 400,
      body: {
        ok: false,
        code: "INVALID_STATE",
        error: `Bounty must be DRAFT to deploy (got ${bounty.status})`,
      },
    };
  }

  const attestorAddress = Keypair.fromSecret(params.attestorSecret).publicKey();
  const payload = buildDeployMultiReleasePayload({
    bountyId: bounty.id,
    title: bounty.title,
    description: bounty.description,
    totalUsdc: bounty.total_usdc,
    proverSplitPct: bounty.prover_split_pct,
    fixerSplitPct: bounty.fixer_split_pct,
    maintainerAddress: bounty.maintainer_address,
    reviewerAddress: bounty.reviewer_address,
    developerAddress: bounty.developer_address,
    attestorAddress,
  });

  const resp = await params.twClient.deployMultiRelease(payload);
  if (!resp.unsignedTransaction) {
    return {
      status: 502,
      body: {
        ok: false,
        code: "UPSTREAM_ERROR",
        error: "Trustless Work deploy returned no unsignedTransaction",
      },
    };
  }

  return {
    status: 200,
    body: { ok: true, unsignedTransaction: resp.unsignedTransaction },
  };
}

export async function submitDeployService(params: {
  bountyId: string;
  signedXdr: string;
  db: Client;
  twClient: TrustlessWorkClient;
}): Promise<ServiceResult> {
  const bounty = await getBountyById(params.db, params.bountyId);
  if (!bounty) {
    return {
      status: 404,
      body: { ok: false, code: "BOUNTY_NOT_FOUND", error: "Bounty not found" },
    };
  }
  if (bounty.status !== "DRAFT") {
    return {
      status: 400,
      body: {
        ok: false,
        code: "INVALID_STATE",
        error: `Bounty must be DRAFT to submit deploy (got ${bounty.status})`,
      },
    };
  }

  const txHash = deriveTxHashFromSignedXdr(params.signedXdr);
  const resp = await params.twClient.sendTransaction(params.signedXdr);
  if (resp.status !== "SUCCESS" || !resp.contractId) {
    return {
      status: 502,
      body: {
        ok: false,
        code: "DEPLOY_FAILED",
        error: resp.message || "Trustless Work send-transaction did not return contractId",
      },
    };
  }

  await markBountyDeployed(params.db, bounty.id, resp.contractId, txHash);

  return {
    status: 200,
    body: {
      ok: true,
      contractId: resp.contractId,
      txHash,
      explorerUrl: explorerTxUrl(txHash),
      contractExplorerUrl: explorerContractUrl(resp.contractId),
    },
  };
}

export async function prepareFundService(params: {
  bountyId: string;
  signer: string;
  db: Client;
  twClient: TrustlessWorkClient;
}): Promise<ServiceResult> {
  const bounty: BountyRecord | null = await getBountyById(
    params.db,
    params.bountyId
  );
  if (!bounty) {
    return {
      status: 404,
      body: { ok: false, code: "BOUNTY_NOT_FOUND", error: "Bounty not found" },
    };
  }
  if (bounty.maintainer_address !== params.signer) {
    return {
      status: 403,
      body: {
        ok: false,
        code: "FORBIDDEN_SIGNER",
        error: "Only the bounty maintainer can fund this escrow",
      },
    };
  }
  if (bounty.status !== "DEPLOYED_UNFUNDED" || !bounty.contract_id) {
    return {
      status: 400,
      body: {
        ok: false,
        code: "INVALID_STATE",
        error: `Bounty must be DEPLOYED_UNFUNDED to fund (got ${bounty.status})`,
      },
    };
  }

  const resp = await params.twClient.fundEscrow({
    contractId: bounty.contract_id,
    signer: params.signer,
    amount: bounty.total_usdc,
  });

  if (!resp.unsignedTransaction) {
    return {
      status: 502,
      body: {
        ok: false,
        code: "UPSTREAM_ERROR",
        error: "Trustless Work fund-escrow returned no unsignedTransaction",
      },
    };
  }

  return {
    status: 200,
    body: { ok: true, unsignedTransaction: resp.unsignedTransaction },
  };
}

export async function submitFundService(params: {
  bountyId: string;
  signedXdr: string;
  db: Client;
  twClient: TrustlessWorkClient;
}): Promise<ServiceResult> {
  const bounty = await getBountyById(params.db, params.bountyId);
  if (!bounty) {
    return {
      status: 404,
      body: { ok: false, code: "BOUNTY_NOT_FOUND", error: "Bounty not found" },
    };
  }
  if (bounty.status !== "DEPLOYED_UNFUNDED" || !bounty.contract_id) {
    return {
      status: 400,
      body: {
        ok: false,
        code: "INVALID_STATE",
        error: `Bounty must be DEPLOYED_UNFUNDED to submit fund (got ${bounty.status})`,
      },
    };
  }

  const txHash = deriveTxHashFromSignedXdr(params.signedXdr);
  const resp = await params.twClient.sendTransaction(params.signedXdr);
  if (resp.status !== "SUCCESS") {
    return {
      status: 502,
      body: {
        ok: false,
        code: "FUND_FAILED",
        error: resp.message || "Trustless Work fund submission failed",
      },
    };
  }

  await markBountyFunded(params.db, bounty.id, txHash);

  return {
    status: 200,
    body: {
      ok: true,
      txHash,
      explorerUrl: explorerTxUrl(txHash),
    },
  };
}
