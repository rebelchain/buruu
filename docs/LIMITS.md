# Limits and scope boundaries

This document states explicitly what Buruu verifies today, what relies on simulated data or platform guarantees, and what remains outside hackathon scope.

## Real today vs. simulated

| Component / flow | Current status | Details |
| :--- | :--- | :--- |
| **Backend API, SQLite/libSQL persistence, HMAC verifier, SHA-256 anti-tamper guard, Trustless Work V1 client, Stellar RPC/Horizon trustline checker** | **Real implementation** | Verified offline with `11/11` Red-Green and unit tests (`npm test`) plus full Next.js production build (`npm run build`). |
| **Live Stellar Testnet escrow flow (Path B)** | **Real implementation (credentials required)** | Maintainer sign-in via Cavos `@cavos/kit`, Classic USDC trustline activation, `/bounties/new`, `Deploy Escrow`, `Fund Escrow`, and `POST /api/webhooks/ci-proof` work end-to-end against `https://dev.api.trustlesswork.com` and Stellar Testnet once `.env.local` credentials and Testnet USDC (from Circle Faucet) are provided, or via [live-testnet-smoke.mjs](../scripts/live-testnet-smoke.mjs). |
| **Zero-login showcase (`/bounties/demo-showcase`, Path A)** | **Simulated (`DEMO_SEED`)** | Uses deterministic seeded addresses, contract ID, and transaction hashes from [demo-seed.ts](../src/lib/demo-seed.ts) (explicitly labeled `Demo Mode · Simulated` in the UI) so judges can inspect the full 20/80 pipeline and `422 TEST_HASH_MISMATCH` sandbox without a wallet or API keys. |
| **Deployed public Vercel URL & live-URL E2E pass** | **Not yet deployed** | Browser E2E (`1440x900` and `390x844`, `0` console/page errors) was verified on the local production build (`next start`). Live deployed URL verification and fresh-clone remote verification will run once deployed. |

## Testnet-only and operational caps

- **Network restriction:** Stellar Testnet only (`Test SDF Network ; September 2015`). Mainnet deployment and real-money payouts are strictly out of scope.
- **UI bounty amount guardrail:** `/bounties/new` caps `totalUsdc` at `10,000,000` in the form input; live smoke runs default to `5` Testnet USDC (`SMOKE_TOTAL_USDC=5`).
- **Trustless Work V1 rate limit:** Upstream Testnet API enforces `50 req / 60s`. Buruu caches `GET /helper/get-escrow-by-contract-ids` reads in process memory for `10s TTL` and degrades to `escrowSyncStatus: "unavailable"` if the indexer fails.

## Managed by platform (`MANAGED_BY_PLATFORM`)

- **Hosting & TLS:** Vercel serverless runtime, TLS termination, and edge DDoS mitigation (when deployed).
- **Managed database:** Turso `libSQL` storage and backups (when deployed remotely; local dev uses SQLite `file:./local.db`).
- **Wallet key isolation & reserve sponsorship:** Cavos `@cavos/kit` GitHub OAuth vault, embedded signer isolation, and Testnet XLM reserve/trustline sponsorship.
- **On-chain escrow execution & indexing:** Trustless Work V1 Soroban Multi-Release Escrow contracts and indexer API.

## Untested or out of scope (`UNTESTED` / Hackathon Scope)

- **No external audit:** Tested by the team on Stellar Testnet and offline Red-Green test suites; not externally audited.
- **No custom Soroban contracts:** Explicitly uses Trustless Work V1 Multi-Release Escrow only.
- **No `@cavos/reserve`:** Excluded because it supports classic operations only and rejects Soroban/arbitrary XDR envelopes.
- **No multi-instance distributed rate limiting:** Inbound rate limiting and `10s` indexer cache are per-process, not backed by Redis/Upstash.
- **No high-concurrency burst load testing:** Load behavior above Trustless Work V1's `50 req / 60s` cap is untested.
- **No GitHub App OIDC JWT attestation:** Webhook authentication uses repo-scoped HMAC-SHA256 (`GITHUB_WEBHOOK_SECRET`) rather than short-lived GitHub Actions OIDC tokens.
- **No dispute arbitration UI:** `disputeResolver` is wired on-chain to the Maintainer's `G...` wallet, but no interactive dispute resolution screen is built.
- **No multi-repo GitHub App installation, org billing, or browser extension wallet fallback (Freighter/Lobstr).**

## Roadmap beyond hackathon

1. Execute and pin a live Stellar Testnet showcase escrow (`contractId` + 4 real Stellar Expert transaction hashes) into [demo-seed.ts](../src/lib/demo-seed.ts).
2. Replace repo-scoped HMAC secrets with GitHub Actions OIDC JWT verification and repository/workflow-ref pinning.
3. Add distributed Redis rate limiting and idempotency locking for multi-region serverless deployments.
4. Commission an independent security review before any Stellar Mainnet consideration.
