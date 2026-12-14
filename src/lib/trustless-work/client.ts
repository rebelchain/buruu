import {
  TRUSTLESS_WORK_V1_BASE_URL,
  USDC_ASSET_CODE,
  USDC_TESTNET_ISSUER,
} from "@/lib/constants";

export class UpstreamTimeoutError extends Error {
  readonly statusCode = 504;
  readonly code = "UPSTREAM_TIMEOUT";

  constructor(endpoint: string, timeoutMs: number) {
    super(`Trustless Work V1 request to ${endpoint} timed out after ${timeoutMs}ms`);
    this.name = "UpstreamTimeoutError";
  }
}

export class TrustlessWorkApiError extends Error {
  readonly statusCode: number;
  readonly endpoint: string;

  constructor(endpoint: string, statusCode: number, message: string) {
    super(`Trustless Work V1 ${endpoint} failed (${statusCode}): ${message}`);
    this.name = "TrustlessWorkApiError";
    this.statusCode = statusCode;
    this.endpoint = endpoint;
  }
}

export interface DeployMultiReleasePayload {
  signer: string;
  engagementId: string;
  title: string;
  description: string;
  platformFee: number;
  roles: {
    approver: string;
    serviceProvider: string;
    platformAddress: string;
    releaseSigner: string;
    disputeResolver: string;
  };
  trustline: {
    address: string;
    symbol: string;
  };
  milestones: [
    { description: string; amount: number; receiver: string },
    { description: string; amount: number; receiver: string }
  ];
}

export interface FundEscrowPayload {
  contractId: string;
  signer: string;
  amount: number;
}

export interface ChangeMilestoneStatusPayload {
  contractId: string;
  milestoneIndex: "0" | "1";
  newStatus: string;
  newEvidence: string;
  serviceProvider: string;
}

export interface ApproveMilestonePayload {
  contractId: string;
  milestoneIndex: "0" | "1";
  approver: string;
}

export interface ReleaseMilestoneFundsPayload {
  contractId: string;
  milestoneIndex: "0" | "1";
  releaseSigner: string;
}

export interface EscrowRequestResponse {
  status: "SUCCESS" | "FAILED";
  unsignedTransaction?: string;
  message?: string;
}

export interface SendTransactionResponse {
  status: "SUCCESS" | "FAILED";
  message: string;
  contractId?: string;
  escrow?: Record<string, unknown>;
}

export interface TrustlessWorkClientOptions {
  baseUrl?: string;
  apiKey?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  cacheTtlMs?: number;
}

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

export function buildDeployMultiReleasePayload(params: {
  bountyId: string;
  title: string;
  description: string;
  totalUsdc: number;
  proverSplitPct: number;
  fixerSplitPct: number;
  maintainerAddress: string;
  reviewerAddress: string;
  developerAddress: string;
  attestorAddress: string;
  trustlineAddress?: string;
}): DeployMultiReleasePayload {
  if (params.proverSplitPct + params.fixerSplitPct !== 100) {
    throw new Error("Milestone split percentages must sum to 100");
  }
  if (params.totalUsdc <= 0) {
    throw new Error("Total bounty USDC must be positive");
  }

  const trustlineAddress = params.trustlineAddress ?? USDC_TESTNET_ISSUER;
  if (trustlineAddress !== USDC_TESTNET_ISSUER) {
    throw new Error(
      `Invalid V1 trustline.address: expected classic USDC issuer ${USDC_TESTNET_ISSUER}, got ${trustlineAddress}`
    );
  }

  const m1Amount = Number(
    ((params.totalUsdc * params.proverSplitPct) / 100).toFixed(7)
  );
  const m2Amount = Number((params.totalUsdc - m1Amount).toFixed(7));

  return {
    signer: params.maintainerAddress,
    engagementId: `buruu-bounty-${params.bountyId}`,
    title: params.title,
    description: params.description,
    platformFee: 0,
    roles: {
      approver: params.attestorAddress,
      serviceProvider: params.attestorAddress,
      platformAddress: params.maintainerAddress,
      releaseSigner: params.attestorAddress,
      disputeResolver: params.maintainerAddress,
    },
    trustline: {
      address: trustlineAddress,
      symbol: USDC_ASSET_CODE,
    },
    milestones: [
      {
        description: `Milestone 1 (${params.proverSplitPct}%): Failing reproduction test verified by CI`,
        amount: m1Amount,
        receiver: params.reviewerAddress,
      },
      {
        description: `Milestone 2 (${params.fixerSplitPct}%): Passing fix on identical SHA-256 test verified by CI`,
        amount: m2Amount,
        receiver: params.developerAddress,
      },
    ],
  };
}

export class TrustlessWorkClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly cacheTtlMs: number;
  private readonly readCache = new Map<string, CacheEntry>();

  constructor(options: TrustlessWorkClientOptions = {}) {
    this.baseUrl = (
      options.baseUrl ??
      process.env.TRUSTLESS_WORK_BASE_URL ??
      TRUSTLESS_WORK_V1_BASE_URL
    ).replace(/\/$/, "");
    this.apiKey = options.apiKey ?? process.env.TRUSTLESS_WORK_API_KEY ?? "";
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.cacheTtlMs = options.cacheTtlMs ?? 10_000;
  }

  private async request<T>(
    path: string,
    init: { method: "GET" | "POST"; body?: unknown }
  ): Promise<T> {
    if (!this.apiKey) {
      throw new TrustlessWorkApiError(path, 500, "TRUSTLESS_WORK_API_KEY is not configured");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method: init.method,
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.apiKey,
        },
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
        signal: controller.signal,
      });

      const rawText = await response.text();
      let parsed: unknown;
      try {
        parsed = rawText ? JSON.parse(rawText) : {};
      } catch {
        parsed = { message: rawText };
      }

      if (!response.ok) {
        const msg =
          typeof parsed === "object" &&
          parsed !== null &&
          "message" in parsed &&
          typeof (parsed as { message: unknown }).message === "string"
            ? (parsed as { message: string }).message
            : rawText || response.statusText;
        throw new TrustlessWorkApiError(path, response.status, msg);
      }

      return parsed as T;
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new UpstreamTimeoutError(path, this.timeoutMs);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  async deployMultiRelease(
    payload: DeployMultiReleasePayload
  ): Promise<EscrowRequestResponse> {
    if (payload.trustline.address !== USDC_TESTNET_ISSUER) {
      throw new Error(
        `Trustless Work V1 requires classic USDC issuer ${USDC_TESTNET_ISSUER}`
      );
    }
    return this.request<EscrowRequestResponse>("/deployer/multi-release", {
      method: "POST",
      body: payload,
    });
  }

  async fundEscrow(payload: FundEscrowPayload): Promise<EscrowRequestResponse> {
    return this.request<EscrowRequestResponse>(
      "/escrow/multi-release/fund-escrow",
      {
        method: "POST",
        body: payload,
      }
    );
  }

  async changeMilestoneStatus(
    payload: ChangeMilestoneStatusPayload
  ): Promise<EscrowRequestResponse> {
    if (typeof payload.milestoneIndex !== "string") {
      throw new Error("Trustless Work V1 requires string milestoneIndex");
    }
    return this.request<EscrowRequestResponse>(
      "/escrow/multi-release/change-milestone-status",
      {
        method: "POST",
        body: {
          contractId: payload.contractId,
          milestoneIndex: payload.milestoneIndex,
          newStatus: payload.newStatus,
          newEvidence: payload.newEvidence,
          serviceProvider: payload.serviceProvider,
        },
      }
    );
  }

  async approveMilestone(
    payload: ApproveMilestonePayload
  ): Promise<EscrowRequestResponse> {
    if (typeof payload.milestoneIndex !== "string") {
      throw new Error("Trustless Work V1 requires string milestoneIndex");
    }
    // Verified V1 OpenAPI schema: ONLY contractId, milestoneIndex, approver (no newFlag/approved)
    return this.request<EscrowRequestResponse>(
      "/escrow/multi-release/approve-milestone",
      {
        method: "POST",
        body: {
          contractId: payload.contractId,
          milestoneIndex: payload.milestoneIndex,
          approver: payload.approver,
        },
      }
    );
  }

  async releaseMilestoneFunds(
    payload: ReleaseMilestoneFundsPayload
  ): Promise<EscrowRequestResponse> {
    if (typeof payload.milestoneIndex !== "string") {
      throw new Error("Trustless Work V1 requires string milestoneIndex");
    }
    return this.request<EscrowRequestResponse>(
      "/escrow/multi-release/release-milestone-funds",
      {
        method: "POST",
        body: {
          contractId: payload.contractId,
          milestoneIndex: payload.milestoneIndex,
          releaseSigner: payload.releaseSigner,
        },
      }
    );
  }

  async sendTransaction(signedXdr: string): Promise<SendTransactionResponse> {
    return this.request<SendTransactionResponse>("/helper/send-transaction", {
      method: "POST",
      body: { signedXdr },
    });
  }

  async getEscrowByContractId(
    contractId: string,
    signer?: string
  ): Promise<Record<string, unknown> | null> {
    const cacheKey = `${contractId}:${signer ?? ""}`;
    const cached = this.readCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as Record<string, unknown> | null;
    }

    const params = new URLSearchParams();
    params.append("contractIds[]", contractId);
    params.append("validateOnChain", "true");
    if (signer) {
      params.append("signer", signer);
    }

    const res = await this.request<Record<string, unknown>[]>(
      `/helper/get-escrow-by-contract-ids?${params.toString()}`,
      { method: "GET" }
    );
    const first = Array.isArray(res) && res.length > 0 ? res[0] : null;
    this.readCache.set(cacheKey, {
      data: first,
      expiresAt: Date.now() + this.cacheTtlMs,
    });
    return first;
  }
}
