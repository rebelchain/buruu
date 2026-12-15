# Architecture

Buruu is a modular Next.js App Router application (`src/app/`, `src/components/`, `src/lib/`) paired with a standalone demo target repository (`examples/demo-repo/`) and a Trustless Work V1 Multi-Release Escrow on Stellar Testnet. No custom Soroban contract and no runtime AI/LLM sit in the payout decision path: every payout transition is governed by deterministic GitHub Actions SHA-256 verification and on-chain escrow rules.

## System topology

```mermaid
flowchart TD
  Browser["Browser UI + Cavos @cavos/kit (GitHub OAuth, signXdr)"]
  GH["GitHub Actions Runner (bounty-verify.yml + SHA-256 + HMAC)"]
  Server["Next.js App Router API + CI Attestor (Trusted Server Boundary)"]
  DB["SQLite / Turso libSQL (bounties, webhook_deliveries)"]
  TW["Trustless Work V1 Testnet API (Multi-Release Escrow + Indexer)"]
  RPC["Stellar Testnet RPC (Fallback: Horizon Testnet)"]

  Browser -->|"Create bounty, prepare/submit signed XDR"| Server
  GH -->|"POST /api/webhooks/ci-proof (HMAC-SHA256 + deliveryId)"| Server
  Server -->|"State, SHA-256 lock, idempotency checkpoints"| DB
  Server -->|"Trustline readiness (getAssetBalance)"| RPC
  Server -->|"Deploy, fund, 3-step milestone release, 10s TTL reads"| TW
```

## Trust boundary (on-chain vs. off-chain)

The on-chain source of truth lives on Stellar Testnet inside a single Trustless Work V1 Multi-Release Escrow funded with Classic Testnet USDC (issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`). That contract enforces immutable milestone amounts (default 20% to the Reviewer on Milestone 0, 80% to the Developer on Milestone 1), fixed receiver `G...` addresses, and role-gated transitions across `approver`, `serviceProvider`, `releaseSigner`, and `disputeResolver`. Buruu reads escrow balances and milestone flags directly from Trustless Work V1 indexer endpoints (`GET /helper/get-escrow-by-contract-ids`) instead of running a custom blockchain indexer.

The off-chain trusted server boundary runs inside Next.js Route Handlers and the `CI_ATTESTOR` module. It proxies all Trustless Work V1 REST calls so `TRUSTLESS_WORK_API_KEY` never reaches the browser. It verifies incoming GitHub Actions webhooks with timing-safe HMAC-SHA256 (`GITHUB_WEBHOOK_SECRET`), enforces `X-Buruu-Delivery-Id` primary-key uniqueness in SQLite or Turso libSQL, and enforces the SHA-256 lock rule (`PROVE_BUG` locks `locked_test_path` and `locked_test_sha256` on `FAIL`; `FIX_BUG` requires `PASS` with an identical path and byte-for-byte `testSha256`). When a milestone qualifies, `CI_ATTESTOR` signs the exact `unsignedTransaction` XDR envelopes for `change-milestone-status`, `approve-milestone`, and `release-milestone-funds` using `CI_ATTESTOR_SECRET` via `@stellar/stellar-sdk` without re-simulating or mutating operations.

The off-chain untrusted client boundary covers the browser, Cavos `@cavos/kit`, and the GitHub Actions runner. The browser holds zero server secrets; Maintainers sign `deploy` and `fund` `unsignedTransaction` envelopes on-device through Cavos `wallet.signXdr()` and post `signedXdr` back to the server for submission. Incoming webhook payloads from GitHub Actions remain untrusted until HMAC signature, Zod schema, `deliveryId` uniqueness, `repoSlug`, and SHA-256 checks all pass on the server.

## Module responsibilities

| Module | File path | Responsibility |
| :--- | :--- | :--- |
| **Trustless Work V1 client** | [client.ts](../src/lib/trustless-work/client.ts) | Strict V1 payload builders (enforcing Classic USDC issuer `G...` and string `milestoneIndex`), `15s` `AbortController` timeouts, `10s` TTL read cache for indexer queries. |
| **HMAC verifier** | [hmac.ts](../src/lib/ci-verifier/hmac.ts) | Timing-safe `crypto.timingSafeEqual` verification of `X-Buruu-Signature-256` against raw request bodies. |
| **CI Attestor** | [attestor.ts](../src/lib/ci-verifier/attestor.ts) | Enforces M1 `FAIL` lock, M2 `PASS` + SHA-256 match (`422 TEST_HASH_MISMATCH`), `409 DUPLICATE_DELIVERY` replay guard, exact XDR signing, deterministic `txHash` derivation, and per-step checkpoint resume. |
| **Bounty lifecycle service** | [service.ts](../src/lib/bounties/service.ts) | Zod payload validation, USDC trustline pre-check (`422 MISSING_USDC_TRUSTLINE`), maintainer signer authorization (`403 FORBIDDEN_SIGNER`), deploy/fund orchestration, and graceful indexer fallback. |
| **Stellar trustline checker** | [trustline.ts](../src/lib/stellar/trustline.ts) | Checks Classic USDC trustline readiness via Stellar Testnet RPC `getAssetBalance` with `10s` timeout and automatic fallback to Horizon Testnet `/accounts/{address}`. |
| **SQLite / libSQL persistence** | [client.ts](../src/lib/db/client.ts), [bounties.ts](../src/lib/db/bounties.ts) | Persists `bounties` state machine (`DRAFT` -> `DEPLOYED_UNFUNDED` -> `FUNDED` -> `M1_PAID` -> `COMPLETED`), `m1_step`/`m2_step` checkpoints, and `webhook_deliveries` audit trail. |
| **Cavos wallet provider** | [wallet-provider.tsx](../src/components/wallet-provider.tsx) | Wraps `@cavos/kit` (`0.7.1`) for GitHub OAuth sign-in, `wallet.create()`, `wallet.addTrustline()` (Classic Testnet USDC), and `wallet.signXdr()`. |
| **Demo CI workflow** | [bounty-verify.yml](../examples/demo-repo/.github/workflows/bounty-verify.yml) | Runs `npm test` on PRs labeled `stage:prove-bug` or `stage:fix-bug`, hashes `tests/pricing.repro.test.ts` with `sha256sum`, signs JSON with `openssl dgst -sha256 -hmac`, and POSTs to `/api/webhooks/ci-proof`. |

## Deterministic dual-payout state machine

A bounty starts in `DRAFT` after the server confirms all three Stellar `G...` addresses hold authorized Classic Testnet USDC trustlines. It moves to `DEPLOYED_UNFUNDED` once the Maintainer signs the V1 deploy XDR via Cavos `wallet.signXdr()` and the server submits it through `POST /helper/send-transaction`, persisting `contract_id` and `deploy_tx_hash`. It moves to `FUNDED` once the Maintainer signs and submits the V1 fund XDR, persisting `fund_tx_hash`.

When GitHub Actions sends a `PROVE_BUG` proof with `testResult: "FAIL"`, the server locks `locked_test_path` and `locked_test_sha256`, and `CI_ATTESTOR` steps Milestone `"0"` through `STATUS_CHANGED`, `APPROVED`, and `RELEASED` to pay 20% USDC to the Reviewer and transition the bounty to `M1_PAID`. When GitHub Actions sends a `FIX_BUG` proof with `testResult: "PASS"`, the server verifies `testFilePath === locked_test_path` and `testSha256 === locked_test_sha256` (returning `422 TEST_HASH_MISMATCH` on any mismatch), then `CI_ATTESTOR` steps Milestone `"1"` through `STATUS_CHANGED`, `APPROVED`, and `RELEASED` to pay 80% USDC to the Developer and transition the bounty to `COMPLETED`.

## Key design trade-offs

Buruu uses Trustless Work V1 Multi-Release Escrow rather than a custom Soroban contract to reuse an existing Soroban multi-release escrow primitive and its indexer endpoints without introducing custom contract attack surface during a hackathon window.

Payout verification uses deterministic SHA-256 CI attestation rather than a runtime LLM reviewer so payout decisions cannot hallucinate or be prompt-injected. The sole condition for Milestone 2 is byte-for-byte test file equality plus a passing test run.

Both Cavos `wallet.signXdr()` and server-side `TransactionBuilder.fromXDR` sign the exact XDR envelope returned by Trustless Work V1 without re-simulation, preventing Soroban auth-entry or footprint invalidation. Payload builders in [client.ts](../src/lib/trustless-work/client.ts) strictly enforce the Classic Stellar USDC issuer `G...` (`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`) rather than the Soroban SAC `C...`, matching Trustless Work V1's `trustline.address` schema.

## Timeouts, rate limits, and fallbacks

Every Trustless Work V1 call runs under a `15s` `AbortController` timeout and returns `504 UPSTREAM_TIMEOUT` if stalled. Because `m1_step` and `m2_step` persist after each confirmed sub-step (`STATUS_CHANGED`, `APPROVED`, `RELEASED`), a retry resumes from the incomplete step without repeating completed on-chain transactions.

To stay within Trustless Work V1's `50 req / 60s` read limit, `GET /helper/get-escrow-by-contract-ids` responses are cached in server memory for `10s TTL`. If the indexer is unreachable or times out, `GET /api/bounties/[id]` returns HTTP `200` with `escrowSyncStatus: "unavailable"` while keeping the local SQLite or Turso bounty state and CI audit log readable.

Classic USDC trustline checks in [trustline.ts](../src/lib/stellar/trustline.ts) run with a `10s` `AbortController` timeout against Stellar Testnet RPC and fall back automatically to read-only Horizon Testnet (`https://horizon-testnet.stellar.org/accounts/{address}`) on RPC errors or timeouts. If a Maintainer cancels `wallet.signXdr()` during deploy or fund, the bounty stays in `DRAFT` or `DEPLOYED_UNFUNDED` so the action can be retried cleanly.
