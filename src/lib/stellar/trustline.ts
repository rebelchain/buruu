import { Asset, Networks, rpc, StrKey } from "@stellar/stellar-sdk";
import {
  STELLAR_TESTNET_HORIZON_URL,
  STELLAR_TESTNET_RPC_URL,
  USDC_ASSET_CODE,
  USDC_TESTNET_ISSUER,
} from "@/lib/constants";

export interface TrustlineCheckResult {
  address: string;
  hasTrustline: boolean;
  authorized: boolean;
  balanceUsdc: string;
  source: "rpc" | "horizon";
}

export function isValidStellarPublicKey(address: string): boolean {
  return StrKey.isValidEd25519PublicKey(address);
}

export function formatStroopsToUsdc(stroops: string): string {
  const n = BigInt(stroops);
  const whole = n / BigInt(10_000_000);
  const frac = (n % BigInt(10_000_000))
    .toString()
    .padStart(7, "0")
    .replace(/0+$/, "");
  return frac.length > 0 ? `${whole.toString()}.${frac}` : whole.toString();
}

export interface CheckTrustlineOptions {
  rpcUrl?: string;
  horizonUrl?: string;
  timeoutMs?: number;
  rpcServer?: Pick<rpc.Server, "getAssetBalance">;
  fetchImpl?: typeof fetch;
}

/**
 * Checks whether a Stellar Testnet G... account holds a classic USDC trustline.
 * Primary: Stellar RPC `server.getAssetBalance(address, usdc, Networks.TESTNET)`.
 * Fallback (on RPC error/timeout): Horizon Testnet `/accounts/{address}`.
 */
export async function checkUsdcTrustline(
  address: string,
  options: CheckTrustlineOptions = {}
): Promise<TrustlineCheckResult> {
  if (!isValidStellarPublicKey(address)) {
    throw new Error(`Invalid Stellar G... public key: ${address}`);
  }

  const timeoutMs = options.timeoutMs ?? 10_000;
  const usdc = new Asset(USDC_ASSET_CODE, USDC_TESTNET_ISSUER);

  try {
    const server =
      options.rpcServer ??
      new rpc.Server(options.rpcUrl ?? STELLAR_TESTNET_RPC_URL, {
        timeout: timeoutMs,
      });

    const res = await server.getAssetBalance(address, usdc, Networks.TESTNET);
    if (!res.balanceEntry) {
      return {
        address,
        hasTrustline: false,
        authorized: false,
        balanceUsdc: "0",
        source: "rpc",
      };
    }

    return {
      address,
      hasTrustline: true,
      authorized: res.balanceEntry.authorized,
      balanceUsdc: formatStroopsToUsdc(res.balanceEntry.amount),
      source: "rpc",
    };
  } catch {
    // Fallback to Horizon read-only account lookup per SYSTEM.md
    const horizonUrl = (
      options.horizonUrl ?? STELLAR_TESTNET_HORIZON_URL
    ).replace(/\/$/, "");
    const fetchImpl = options.fetchImpl ?? fetch;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetchImpl(`${horizonUrl}/accounts/${address}`, {
        method: "GET",
        signal: controller.signal,
      });

      if (response.status === 404) {
        return {
          address,
          hasTrustline: false,
          authorized: false,
          balanceUsdc: "0",
          source: "horizon",
        };
      }

      if (!response.ok) {
        throw new Error(
          `Horizon fallback failed with status ${response.status}`
        );
      }

      const data = (await response.json()) as {
        balances?: Array<{
          asset_code?: string;
          asset_issuer?: string;
          balance?: string;
          is_authorized?: boolean;
        }>;
      };

      const entry = (data.balances ?? []).find(
        (b) =>
          b.asset_code === USDC_ASSET_CODE &&
          b.asset_issuer === USDC_TESTNET_ISSUER
      );

      if (!entry) {
        return {
          address,
          hasTrustline: false,
          authorized: false,
          balanceUsdc: "0",
          source: "horizon",
        };
      }

      return {
        address,
        hasTrustline: true,
        authorized: entry.is_authorized !== false,
        balanceUsdc: entry.balance ?? "0",
        source: "horizon",
      };
    } finally {
      clearTimeout(timer);
    }
  }
}
