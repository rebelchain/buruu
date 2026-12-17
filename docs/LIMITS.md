# Limits and scope boundaries

This document states explicitly what Buruu verifies live on Stellar Testnet today, what relies on simulated sandbox UI or platform guarantees, and what remains outside hackathon scope.

## Real today vs. simulated

| Component / flow | Current status | Details |
| :--- | :--- | :--- |
| **Production web app & API (`https://buruu.vercel.app`)** | **Live on Vercel + Turso** | Deployed to `https://buruu.vercel.app` with Vercel Functions and Turso `libSQL` (`GET /api/health` verified `ok: true, db: "ready"`). |
| **Live Stellar Testnet escrow + GitHub Actions flow** | **Verified end-to-end live** | Completed full live cycle on `rebelchain/buruu-demo-repo` -> bounty `9b2215b3-c549-40e0-8b1c-7d3ec7a042f7` -> Trustless Work V1 contract `CDFQIEZMORXKX4MP3VYGDIEK2D4QXJNRJSZH5AVFR5YQTLWT4LAMFEQ3` (`Deploy`, `Fund 5 USDC`, PR #1 M1 20% release, PR #2 `422 TEST_HASH_MISMATCH`, PR #3 M2 80% release). |
| **Zero-login showcase (`/bounties/demo-showcase`)** | **Verified on-chain record + Simulated sandbox buttons** | Contract `CCYCJRG2MQZGGX5WXNZ6FHKKTPMJU62DRTXFCKU6V5WVIAQ3NIJVW2UJ` and all 4 transaction hashes in [demo-seed.ts](../src/lib/demo-seed.ts) are real Stellar Testnet transactions (`0.997 USDC` net to Reviewer, `3.988 USDC` net to Developer after Trustless Work's `0.3%` protocol fee). Only the interactive `Simulate Tampered Hash (422)` and `Simulate Matching Fix (200)` buttons are client-side `Simulated` previews so logged-out judges can test the gate immediately. |
| **Backend invariants & hygiene suite** | **Verified (`15/15` Vitest, `5/5` `verify.sh`)** | Covers HMAC auth, `422 TEST_HASH_MISMATCH`, `409 DUPLICATE_DELIVERY`, `409 CONCURRENT_PROCESSING` atomic milestone lock, V1 payload + exact XDR signing, `504 UPSTREAM_TIMEOUT` checkpoints, `422 MISSING_USDC_TRUSTLINE`, RPC-to-Horizon fallback, env placeholder guard, and zero client-bundle secret leaks. |

## Testnet-only and operational caps

Buruu runs exclusively on Stellar Testnet (`Test SDF Network ; September 2015`). Stellar Mainnet deployment and real-money payouts are outside hackathon scope.

Cavos sponsors base XLM reserves and Classic USDC trustline entries, which leaves newly provisioned accounts with `0.0000000 XLM` spendable balance. Because Trustless Work V1 deploy and fund transactions use the Maintainer as `sourceAccount`, Maintainers need a small Testnet XLM balance for Soroban network fees (~0.01 XLM per transaction) alongside Testnet USDC.

Trustless Work V1 deducts a `0.3%` protocol fee on released milestones and enforces a `50 req / 60s` API rate limit. Buruu caches `GET /helper/get-escrow-by-contract-ids` reads in process memory for `10s TTL` and degrades to `escrowSyncStatus: "unavailable"` if the indexer is unreachable. `POST /api/bounties` enforces a lightweight in-memory, per-process per-IP rate limit (`10 req / 60s`, HTTP `429 RATE_LIMITED`) and caps `totalUsdc` at `1,000,000` in `createBountySchema` (while the `/bounties/new` UI form allows up to `10,000,000`, so amounts above `1,000,000` are rejected by the API with `400 INVALID_PAYLOAD`).

## Managed by platform (`MANAGED_BY_PLATFORM`)

Vercel manages serverless function execution, TLS termination, and edge DDoS mitigation. Turso manages `libSQL` storage and backups in `AWS US East (Virginia)`. Cavos `@cavos/kit` manages GitHub OAuth vaults, embedded signer isolation, and Testnet XLM reserve and trustline sponsorship. Trustless Work V1 manages the Soroban Multi-Release Escrow contracts and indexer API.

## Untested or out of scope (`UNTESTED` / Hackathon Scope)

Buruu has been tested by the team on Stellar Testnet and offline Red-Green suites (`bash scripts/verify.sh`), and has not undergone an external security audit. It uses Trustless Work V1 Multi-Release Escrow exclusively with no custom Soroban contracts, and excludes `@cavos/reserve` because `@cavos/reserve` supports classic operations only and rejects Soroban or arbitrary XDR envelopes.

Multi-instance distributed rate limiting (Redis or Upstash) and burst load behavior above Trustless Work V1's `50 req / 60s` cap are untested. Webhook authentication uses repo-scoped HMAC-SHA256 (`GITHUB_WEBHOOK_SECRET`) instead of GitHub Actions OIDC JWT attestation. On-chain `disputeResolver` is assigned to the Maintainer's `G...` wallet without an interactive dispute UI. Multi-repo GitHub App installation, organization billing, and browser extension wallet fallbacks (Freighter or Lobstr) are not built.

## Roadmap beyond hackathon

Next steps after the hackathon are replacing repo-scoped HMAC secrets with GitHub Actions OIDC JWT verification pinned to repository and workflow refs, adding fee-bump sponsorship for Maintainer Soroban deploy and fund transactions so `0 XLM` Cavos wallets never need manual XLM top-ups, backing rate limits with distributed Redis across serverless regions, and commissioning an independent security review before considering Stellar Mainnet.
