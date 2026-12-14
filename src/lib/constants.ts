export const STELLAR_TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";
export const STELLAR_TESTNET_RPC_URL = "https://soroban-testnet.stellar.org";
export const STELLAR_TESTNET_HORIZON_URL = "https://horizon-testnet.stellar.org";
export const STELLAR_TESTNET_FRIENDBOT_URL = "https://friendbot.stellar.org";
export const STELLAR_TESTNET_EXPLORER_BASE =
  "https://stellar.expert/explorer/testnet";

export const USDC_ASSET_CODE = "USDC" as const;
export const USDC_TESTNET_ISSUER =
  "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5" as const;

export const TRUSTLESS_WORK_V1_BASE_URL = "https://dev.api.trustlesswork.com";

export function explorerTxUrl(txHash: string): string {
  return `${STELLAR_TESTNET_EXPLORER_BASE}/tx/${txHash}`;
}

export function explorerContractUrl(contractId: string): string {
  return `${STELLAR_TESTNET_EXPLORER_BASE}/contract/${contractId}`;
}
