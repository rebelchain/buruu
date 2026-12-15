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

1. **On-chain source of truth (Stellar Testnet via Trustless Work V1 Multi-Release Escrow):**
   - Holds the single funded Classic Testnet USDC escrow vault (`USDC`, issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`).
   - Enforces immutable milestone amounts (default 20% Reviewer on Milestone 0, 80% Developer on Milestone 1), receiver `G...` addresses, and role-gated transitions (`approver`, `serviceProvider`, `releaseSigner`, `disputeResolver`).
   - Escrow balances and milestone flags are read directly from Trustless Work V1 indexer endpoints (`GET /helper/get-escrow-by-contract-ids`), with no custom blockchain indexer daemon.

2. **Off-chain trusted server boundary (Next.js Route Handlers + `CI_ATTESTOR`):**
   - Proxies all Trustless Work V1 REST calls so `TRUSTLESS_WORK_API_KEY` never enters the browser.
   - Verifies incoming GitHub Actions proofs with timing-safe HMAC-SHA256 (`GITHUB_WEBHOOK_SECRET`), enforces `X-Buruu-Delivery-Id` uniqueness in SQLite/libSQL, and enforces the SHA-256 lock invariant (`PROVE_BUG` locks `locked_test_path` + `locked_test_sha256` on `FAIL`; `FIX_BUG` requires `PASS` with identical path and byte-for-byte `testSha256`).
   - Signs exact `unsignedTransaction` XDR envelopes for `change-milestone-status`, `approve-milestone`, and `release-milestone-funds` using `CI_ATTESTOR_SECRET` via `@stellar/stellar-sdk` without re-simulating or mutating operations.

3. **Off-chain untrusted client boundary (Browser + Cavos `@cavos/kit` + GitHub Actions Runner):**
   - Browser holds zero server secrets. Maintainers sign `deploy` and `fund` `unsignedTransaction` envelopes on-device via Cavos `wallet.signXdr()` and post `signedXdr` back to the server for submission.
   - GitHub Actions webhook payloads are treated as untrusted input until HMAC signature, Zod schema, `deliveryId` uniqueness, `repoSlug`, and SHA-256 invariants pass server-side checks.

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

1. `DRAFT`: Maintainer creates bounty after server verifies all three Stellar `G...` addresses hold authorized Classic Testnet USDC trustlines.
2. `DEPLOYED_UNFUNDED`: Maintainer signs exact V1 deploy XDR via Cavos (`wallet.signXdr`) and server submits via `POST /helper/send-transaction`, persisting `contract_id` and `deploy_tx_hash`.
3. `FUNDED`: Maintainer signs exact V1 fund XDR via Cavos and server submits, persisting `fund_tx_hash`.
4. `M1_PAID`: GitHub Actions sends `PROVE_BUG` (`testResult: "FAIL"`). Server locks `locked_test_path` + `locked_test_sha256` and `CI_ATTESTOR` executes Milestone `"0"` (`STATUS_CHANGED` -> `APPROVED` -> `RELEASED`, 20% USDC to Reviewer).
5. `COMPLETED`: GitHub Actions sends `FIX_BUG` (`testResult: "PASS"`). Server verifies `testFilePath === locked_test_path` and `testSha256 === locked_test_sha256` (otherwise `422 TEST_HASH_MISMATCH`), then `CI_ATTESTOR` executes Milestone `"1"` (`STATUS_CHANGED` -> `APPROVED` -> `RELEASED`, 80% USDC to Developer).

## Key design trade-offs

- **Trustless Work V1 Multi-Release Escrow over custom Soroban contracts:** Reuses an existing Soroban multi-release escrow primitive with native indexer endpoints, eliminating custom contract deployment surface during a hackathon window.
- **Deterministic SHA-256 CI attestation over runtime LLM review:** Payout decisions cannot hallucinate or be prompt-injected; the only condition for Milestone 2 is byte-for-byte test file equality plus a passing test run.
- **Exact XDR signing without re-simulation:** Both Cavos `wallet.signXdr` and server-side `TransactionBuilder.fromXDR` sign the exact envelope returned by Trustless Work V1, preventing Soroban auth-entry or footprint invalidation.
- **Classic USDC issuer (`G...`) instead of SAC (`C...`):** Trustless Work V1 `trustline.address` requires the Classic Stellar issuer (`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`), validated strictly in `buildDeployMultiReleasePayload`.

## Timeouts, rate limits, and fallbacks

- **Trustless Work V1 timeout (`15s` `AbortController`):** Aborts stalled calls and returns `504 UPSTREAM_TIMEOUT`. Because `m1_step` and `m2_step` persist after each completed sub-step (`STATUS_CHANGED`, `APPROVED`, `RELEASED`), retries resume from the exact incomplete step without repeating completed on-chain transactions.
- **Trustless Work V1 read rate limit (`50 req / 60s`):** `GET /helper/get-escrow-by-contract-ids` responses are cached in server memory for `10s TTL`. If the indexer is unreachable or times out, `GET /api/bounties/[id]` degrades gracefully to HTTP `200` with `escrowSyncStatus: "unavailable"` while preserving the local SQLite bounty and CI delivery audit log.
- **Stellar RPC timeout (`10s` `AbortController`):** `checkUsdcTrustline` automatically falls back to read-only Horizon Testnet (`https://horizon-testnet.stellar.org/accounts/{address}`) when Stellar RPC errors or times out.
- **Wallet signing cancellation:** If the maintainer cancels `wallet.signXdr()` during deploy or fund, the bounty remains in `DRAFT` or `DEPLOYED_UNFUNDED` in SQLite and can be retried cleanly.
