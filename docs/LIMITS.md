# Limits and scope boundaries

This document states explicitly what Buruu verifies live on Stellar Testnet today, what relies on simulated sandbox UI or platform guarantees, and what remains outside hackathon scope.

## Real today vs. simulated

| Component / flow | Current status | Details |
| :--- | :--- | :--- |
| **Production web app & API (`https://buruu.vercel.app`)** | **Live on Vercel + Turso** | Deployed to `https://buruu.vercel.app` with Vercel Functions and Turso `libSQL` (`GET /api/health` verified `ok: true, db: "ready"`). |
| **Live Stellar Testnet escrow + GitHub Actions flow** | **Verified end-to-end live** | Completed full live cycle on `rebelchain/buruu-demo-repo` -> bounty `9b2215b3-c549-40e0-8b1c-7d3ec7a042f7` -> Trustless Work V1 contract `CDFQIEZMORXKX4MP3VYGDIEK2D4QXJNRJSZH5AVFR5YQTLWT4LAMFEQ3` (`Deploy`, `Fund 5 USDC`, PR #1 M1 20% release, PR #2 `422 TEST_HASH_MISMATCH`, PR #3 M2 80% release). |
| **Zero-login showcase (`/bounties/demo-showcase`)** | **Verified on-chain record + Simulated sandbox buttons** | Contract `CCYCJRG2MQZGGX5WXNZ6FHKKTPMJU62DRTXFCKU6V5WVIAQ3NIJVW2UJ` and all 4 transaction hashes in [demo-seed.ts](../src/lib/demo-seed.ts) are real Stellar Testnet transactions (`0.997 USDC` net to Reviewer, `3.988 USDC` net to Developer after Trustless Work's `0.3%` protocol fee). Only the interactive `Simulate Tampered Hash (422)` and `Simulate Matching Fix (200)` buttons are client-side `Simulated` previews so logged-out judges can test the gate immediately. |
| **Backend invariants & hygiene suite** | **Verified (`14/14` Vitest, `5/5` `verify.sh`)** | Covers HMAC auth, `422 TEST_HASH_MISMATCH`, `409 DUPLICATE_DELIVERY`, V1 payload + exact XDR signing, `504 UPSTREAM_TIMEOUT` checkpoints, `422 MISSING_USDC_TRUSTLINE`, RPC-to-Horizon fallback, env placeholder guard, and zero client-bundle secret leaks. |

## Testnet-only and operational caps

- **Network restriction:** Stellar Testnet only (`Test SDF Network ; September 2015`). Mainnet deployment and real-money payouts are strictly out of scope.
- **Maintainer XLM fee requirement:** Cavos sponsors base XLM reserves and Classic USDC trustline entries, leaving newly provisioned accounts with `0.0000000 XLM` spendable balance. Because Trustless Work V1 transactions use the Maintainer as `sourceAccount`, Maintainers need a small Testnet XLM balance for Soroban network fees (~0.01 XLM per tx) in addition to Testnet USDC.
- **Trustless Work V1 protocol fee & rate limit:** Trustless Work V1 deducts a `0.3%` protocol fee on released milestones and enforces `50 req / 60s`. Buruu caches `GET /helper/get-escrow-by-contract-ids` reads in process memory for `10s TTL` and degrades to `escrowSyncStatus: "unavailable"` if the indexer is unreachable.
- **UI bounty amount guardrail:** `/bounties/new` caps `totalUsdc` at `10,000,000` in the form input.

## Managed by platform (`MANAGED_BY_PLATFORM`)

- **Hosting & TLS:** Vercel serverless runtime, TLS termination, and edge DDoS mitigation.
- **Managed database:** Turso `libSQL` storage and backups in `AWS US East (Virginia)`.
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

1. Replace repo-scoped HMAC secrets with GitHub Actions OIDC JWT verification and repository/workflow-ref pinning.
2. Add fee-bump sponsorship for Maintainer Soroban deploy/fund transactions so Cavos wallets with `0 XLM` never need manual XLM top-ups.
3. Add distributed Redis rate limiting across multi-region serverless replicas.
4. Commission an independent security review before any Stellar Mainnet consideration.
