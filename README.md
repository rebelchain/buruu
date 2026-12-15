# Buruu

[![Built on Stellar Testnet](https://img.shields.io/badge/Built%20on-Stellar%20Testnet-18181b?style=flat-square)](https://developers.stellar.org/docs/networks)
[![Verify](https://github.com/rebelchain/buruu/actions/workflows/verify.yml/badge.svg)](https://github.com/rebelchain/buruu/actions/workflows/verify.yml)
[![Next.js 15.5.29](https://img.shields.io/badge/Next.js-15.5.29-18181b?style=flat-square)](package.json)

**Buruu is a deterministic dual-payout bug bounty platform on Stellar Testnet that splits one Trustless Work V1 Multi-Release USDC escrow between the contributor who proves a bug (20%) and the developer who fixes it (80%) using GitHub Actions SHA-256 attestation and Cavos GitHub-authenticated wallets.** Instead of trusting manual payout clicks or naive "CI passed" webhooks, Buruu hashes the failing reproduction test file on Milestone 1 and requires an identical byte-for-byte SHA-256 match on Milestone 2 before releasing the remaining 80% USDC.

[Verify it yourself](#verify-it-yourself) · [Demo target repo](examples/demo-repo/README.md) · [Testnet smoke script](scripts/live-testnet-smoke.mjs) · Track: Open / Builder Tools (Build Your Bridge)

![Buruu editorial settlement ledger](docs/cover.jpg)

## The problem

Open-source bug bounty workflows break in three predictable ways. First, contributors who invest hours writing a minimal failing reproduction test receive $0 while only the author of the final fix PR collects the payout, which discourages high-signal bug reports. Second, naive "CI passed" webhook triggers can be gamed if a fix PR silently edits or deletes the failing test to make CI green, while manual payout buttons rely on maintainer follow-through across slow cross-border payment rails.

Third, everyday TypeScript and Node contributors drop off when claiming a small bounty requires installing a browser wallet extension, storing a seed phrase, acquiring XLM for Stellar base reserves, and manually adding a Classic USDC trustline before they can receive a single payout (verified against Cavos onboarding documentation, 2026-12-15). Buruu removes wallet friction with Cavos `@cavos/kit` GitHub login and sponsored reserves/trustlines, while binding both milestones of one Trustless Work V1 Multi-Release Escrow to deterministic GitHub Actions SHA-256 proofs.

## Sponsor integration and check by criterion

| Judging criterion / track goal | How Buruu satisfies it | Code & verification pointers |
| :--- | :--- | :--- |
| **Ecosystem tool #1: Trustless Work V1 Multi-Release Escrow** | Server-side V1 REST client deploys a single Classic USDC (`GBBD47...ZLLFLA5`) multi-release escrow (20% Milestone 0 to Reviewer, 80% Milestone 1 to Developer), funds it, reads live indexer state with 10s TTL caching, and runs the 3-step release flow (`change-milestone-status`, `approve-milestone`, `release-milestone-funds`) without mutating `unsignedTransaction` XDR envelopes. | [client.ts](src/lib/trustless-work/client.ts), [service.ts](src/lib/bounties/service.ts), [attestor.ts](src/lib/ci-verifier/attestor.ts) |
| **Ecosystem tool #2: Cavos `@cavos/kit` (`0.7.1`)** | GitHub OAuth sign-in provisions deterministic Stellar Testnet `G...` wallets (`wallet.create()`), activates Classic Testnet USDC trustlines (`wallet.addTrustline()`), and signs exact Trustless Work deploy/fund XDRs on-device (`wallet.signXdr()`). | [wallet-provider.tsx](src/components/wallet-provider.tsx), [bounty-detail-view.tsx](src/components/bounty-detail-view.tsx), [trustline.ts](src/lib/stellar/trustline.ts) |
| **Deterministic anti-tamper verification (zero runtime LLM)** | GitHub Actions computes SHA-256 of `tests/pricing.repro.test.ts` and POSTs an HMAC-SHA256 signed proof to `/api/webhooks/ci-proof`. Milestone 1 locks `locked_test_sha256` on `FAIL`; Milestone 2 requires `PASS` with an identical SHA-256 hash or rejects with `422 TEST_HASH_MISMATCH`. Replay deliveries return `409 DUPLICATE_DELIVERY`. | [route.ts](src/app/api/webhooks/ci-proof/route.ts), [hmac.ts](src/lib/ci-verifier/hmac.ts), [bounty-verify.yml](examples/demo-repo/.github/workflows/bounty-verify.yml) |
| **Working demo: Zero-login Path A + Live Testnet Path B** | Judges can inspect `/`, `/bounties`, and `/bounties/demo-showcase` (labeled `Demo Mode · Simulated` with interactive `422` Tamper Sandbox) with zero login, or run the full live Stellar Testnet flow via `/bounties/new` + Cavos or [live-testnet-smoke.mjs](scripts/live-testnet-smoke.mjs). | [demo-seed.ts](src/lib/demo-seed.ts), [create-bounty-form.tsx](src/components/create-bounty-form.tsx), [live-testnet-smoke.mjs](scripts/live-testnet-smoke.mjs) |
| **Red-Green QA & reproducible CI** | 5 Red-Green core invariant tests, 5 lifecycle/trustline/fallback unit tests, 1 end-to-end demo-repo M1 -> Tamper 422 -> M2 test, repo hygiene guard, and GitHub Actions workflow. | [core-invariants.test.ts](tests/red/core-invariants.test.ts), [bounty-lifecycle.test.ts](tests/unit/bounty-lifecycle.test.ts), [demo-repo-flow.test.ts](tests/unit/demo-repo-flow.test.ts), [verify.yml](.github/workflows/verify.yml) |

## Testnet configuration and quick start

### Verified Stellar Testnet endpoints and asset

- **Network:** Stellar Testnet (`Test SDF Network ; September 2015`)
- **Primary Stellar RPC:** `https://soroban-testnet.stellar.org` (read fallback: `https://horizon-testnet.stellar.org`)
- **Trustless Work V1 Testnet API:** `https://dev.api.trustlesswork.com`
- **USDC Classic Asset (V1 `trustline.address`):** `USDC` issued by `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
- **Testnet USDC Faucet:** [Circle Testnet Faucet](https://faucet.circle.com/) (select Stellar Testnet)
- **Block Explorer:** [Stellar Expert Testnet](https://stellar.expert/explorer/testnet)
- **Live deployment status:** Multi-release escrows are deployed dynamically per bounty via `POST /deployer/multi-release`. The default `/bounties/demo-showcase` route currently renders deterministic `DEMO_SEED` data (explicitly badged `Simulated` in the UI); live on-chain execution is supported end-to-end via Cavos UI (`/bounties/new`) or `node scripts/live-testnet-smoke.mjs --execute` once Testnet credentials are configured in `.env.local`.

### Run locally

Requires Node.js `>= 22.6` (verified on `v24.14.0`) and `npm` (`11.9.0`).

```bash
git clone https://github.com/rebelchain/buruu.git
cd buruu
cp .env.example .env.local
npm ci
npm run dev
```

Open `http://localhost:3000`:

1. **Zero-login Demo Mode (Path A):** Click **Try Demo Proof** or visit `/bounties/demo-showcase` to inspect the 20/80 pipeline, locked SHA-256 gate, and interactive `Simulate Tampered Hash (422)` / `Simulate Matching Fix (200)` sandbox.
2. **Live Stellar Testnet Flow (Path B):** Populate server secrets and Cavos App ID in `.env.local` (see [.env.example](.env.example)), sign in with GitHub via Cavos, activate your USDC trustline, fund with Testnet USDC, and create/deploy/fund a live bounty at `/bounties/new` (or execute via `node scripts/live-testnet-smoke.mjs --execute`).

## Verify it yourself

Run the deterministic local verification suite (zero wallet, zero API keys, zero network required):

```bash
bash scripts/verify.sh
```

This runs 5 checks and prints `ALL CHECKS PASSED (5/5)` on success:

1. `npm run typecheck` (`tsc --noEmit`)
2. `npm test` (`vitest run`: 3 test files, 11/11 tests covering HMAC auth, `422 TEST_HASH_MISMATCH`, `409 DUPLICATE_DELIVERY`, V1 payload + exact XDR signing, `504 UPSTREAM_TIMEOUT` checkpoints, `422 MISSING_USDC_TRUSTLINE`, RPC-to-Horizon fallback, indexer fallback, and the full [examples/demo-repo](examples/demo-repo/README.md) M1 -> Tamper 422 -> M2 flow)
3. `npm --prefix examples/demo-repo test` (confirms the intentional pricing bug reproduces deterministic `FAIL` with `-50 !== 0`)
4. `npm run build` (Next.js `15.5.29` production build with self-hosted `Inter` font)
5. `node scripts/check-hygiene.mjs` (blocks tracked private files, secret patterns, client-bundle secret leaks, placeholders, overclaims, and broken relative links)

## Documentation

- [Architecture](docs/ARCHITECTURE.md): System topology, on-chain vs. off-chain trust boundary, state machine, design trade-offs, and timeout/fallback rules.
- [Security](docs/SECURITY.md): Threat model, least-privilege key model, verified Red-Green test counts, and audit disclaimer.
- [Limits](docs/LIMITS.md): Honest split between live implementation and `DEMO_SEED` simulation, `MANAGED_BY_PLATFORM` items, and out-of-scope boundaries.
- [Demo script](docs/DEMO_SCRIPT.md): Step-by-step 3-minute judge reproduction guide for Path A (zero-login) and Path B (live Stellar Testnet).
- [AI usage](AI_USAGE.md): Runtime zero-LLM confirmation, development AI disclosure, and manual verification record.

*Security notice: Tested by the team on Stellar Testnet and offline Red-Green test suites; not externally audited.*
