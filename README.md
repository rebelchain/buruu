# Buruu

[![Built on Stellar Testnet](https://img.shields.io/badge/Built%20on-Stellar%20Testnet-18181b?style=flat-square)](https://developers.stellar.org/docs/networks)
[![Live on Vercel](https://img.shields.io/badge/Live-buruu.vercel.app-0f766e?style=flat-square)](https://buruu.vercel.app)
[![Verify](https://github.com/rebelchain/buruu/actions/workflows/verify.yml/badge.svg)](https://github.com/rebelchain/buruu/actions/workflows/verify.yml)

**Buruu** splits one USDC bug bounty on Stellar Testnet into two automatic payouts: 20% for proving the bug with a failing test, and 80% for fixing it without touching that test. Maintainers sign in with GitHub via Cavos, fund one Trustless Work V1 Multi-Release escrow, and let GitHub Actions verify each milestone against the locked SHA-256 hash.

[Live App](https://buruu.vercel.app) · [Demo Video (2m 44s)](https://youtu.be/FP5pWLugrkw) · [Try it in a few minutes](#try-it-in-a-few-minutes) · [Live Bounty Proof](https://buruu.vercel.app/bounties/9b2215b3-c549-40e0-8b1c-7d3ec7a042f7) · [Demo Target Repo](https://github.com/rebelchain/buruu-demo-repo) · [Verify it yourself](#verify-it-yourself) · Track: Open / Builder Tools (Build Your Bridge)

![Buruu editorial settlement ledger](docs/cover.jpg)

## Why Buruu Exists

A contributor finds a bug, isolates it into a minimal failing test, and posts it on GitHub. Nothing pays them. Bounty platforms only pay when the final fix merges, so the hardest half of debugging stays unpaid and maintainers keep getting vague bug reports.

Wiring GitHub Actions straight to an escrow removes the manual payout step, but opens a different hole. A green CI check only says the tests passed today. It does not say the test file is the same one that proved the bug. A pull request can weaken an assertion, turn CI green, and unlock the escrow without fixing anything.

Claiming a small payout hits its own wall. A GitHub developer collecting $20 in USDC still has to install a browser extension, store a seed phrase, and buy XLM for gas and reserves before a wallet can even receive it.

Buruu locks the 64-character SHA-256 of the failing test when Milestone 1 pays 20%, rejects any pull request that alters that file with HTTP `422`, and releases the remaining 80% on Stellar only when the real fix passes the exact same test. You can trigger the tamper check directly on `/bounties/demo-showcase` or reproduce the full flow locally with `tests/unit/demo-repo-flow.test.ts`.

## How it works

1. **Fund.** The maintainer signs in with GitHub via Cavos (`@cavos/kit`), which provisions a sponsored Stellar `G...` wallet and Classic USDC trustline, then deploys and funds one Trustless Work V1 Multi-Release escrow. The split is fixed on chain: 20% for Milestone 1, 80% for Milestone 2, with the maintainer keeping the `disputeResolver` role.
2. **Prove.** A prover opens a pull request labeled `stage:prove-bug` with a minimal failing test. GitHub Actions runs `npm test`, confirms the test fails, hashes the test file with `sha256sum`, and posts an HMAC-SHA256 signed payload to `/api/webhooks/ci-proof`. Buruu locks that 64-character digest and releases Milestone 1 (20% USDC).
3. **Guard.** If a later pull request edits or deletes the locked test file to force CI green, `/api/webhooks/ci-proof` rejects it with HTTP `422 TEST_HASH_MISMATCH`. Zero Stellar transactions are signed.
4. **Settle.** A fixer opens a pull request labeled `stage:fix-bug` that patches production code while leaving the test file byte-for-byte identical. GitHub Actions reports `PASS` with the matching SHA-256 digest, and Buruu releases Milestone 2 (80% USDC) on Stellar Testnet.

> **The hash is the link between milestones.** Milestone 2 can only settle against the exact failing test that earned Milestone 1.

```mermaid
flowchart LR
  M["Maintainer (Cavos GitHub)"] -->|"Deploy & fund 100% USDC"| E["Trustless Work V1 Escrow"]
  P["PR #1: stage:prove-bug (FAIL)"] -->|"Lock SHA-256"| A["Buruu CI Attestor"]
  A -->|"20% USDC"| R["Bug Prover"]
  T["PR #2: Tampered test (PASS)"] -->|"Hash mismatch"| X["422 Blocked"]
  F["PR #3: stage:fix-bug (PASS + same SHA-256)"] --> A
  A -->|"80% USDC"| D["Bug Fixer"]
```

## Check by criterion

| Criterion                           | What Buruu implements                                                                                                                                                                 | Code & proof                                                                                                                                                                                                         |
| :---------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Trustless Work V1 Multi-Release** | Server-side V1 client deploys Classic USDC escrows, caches live indexer reads (10s TTL), and executes 3-step milestone releases without mutating XDRs.                                | [client.ts](src/lib/trustless-work/client.ts), [attestor.ts](src/lib/ci-verifier/attestor.ts), [Contract](https://stellar.expert/explorer/testnet/contract/CDFQIEZMORXKX4MP3VYGDIEK2D4QXJNRJSZH5AVFR5YQTLWT4LAMFEQ3) |
| **Cavos `@cavos/kit` (`0.7.1`)**    | GitHub OAuth provisions sponsored Stellar `G...` wallets (`wallet.create`), activates Classic USDC trustlines (`wallet.addTrustline`), and signs deploy/fund XDRs (`wallet.signXdr`). | [wallet-provider.tsx](src/components/wallet-provider.tsx), [trustline.ts](src/lib/stellar/trustline.ts)                                                                                                              |
| **Deterministic anti-tamper CI**    | Timing-safe HMAC-SHA256 verification, SQLite/Turso replay guard (`409`), and byte-for-byte SHA-256 test lock (`422`). Zero runtime LLM.                                               | [hmac.ts](src/lib/ci-verifier/hmac.ts), [route.ts](src/app/api/webhooks/ci-proof/route.ts), [bounty-verify.yml](examples/demo-repo/.github/workflows/bounty-verify.yml)                                              |
| **Working live demo**               | Deployed on Vercel + Turso; completed end-to-end live flow from Cavos UI + real GitHub PRs on `rebelchain/buruu-demo-repo`.                                                           | [buruu.vercel.app](https://buruu.vercel.app), [Live Bounty](https://buruu.vercel.app/bounties/9b2215b3-c549-40e0-8b1c-7d3ec7a042f7)                                                                                  |
| **Red-Green QA & CI**               | 15/15 Vitest tests (6 Red-Green invariants + 9 unit/E2E), repo hygiene guard, and GitHub Actions CI.                                                                                  | [core-invariants.test.ts](tests/red/core-invariants.test.ts), [verify.sh](scripts/verify.sh), [verify.yml](.github/workflows/verify.yml)                                                                             |

## Live Stellar Testnet proof

Executed live on **2026-12-15** via Cavos UI (`https://buruu.vercel.app`), Turso, Trustless Work V1, and real GitHub Actions PRs on [rebelchain/buruu-demo-repo](https://github.com/rebelchain/buruu-demo-repo) (Classic Testnet USDC issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`):

| Step                                       | Result                                    | Stellar Expert (Testnet)                                                                                                              |
| :----------------------------------------- | :---------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| **Escrow Contract (`5.00 USDC`, 20/80)**   | Deployed on Soroban                       | [`CDFQIEZM...4LAMFEQ3`](https://stellar.expert/explorer/testnet/contract/CDFQIEZMORXKX4MP3VYGDIEK2D4QXJNRJSZH5AVFR5YQTLWT4LAMFEQ3)    |
| **Deploy Escrow (Cavos `signXdr`)**        | Confirmed                                 | [`c167194e...72bb4f6ae`](https://stellar.expert/explorer/testnet/tx/c167194ed791fcf5d460d607a35082d98e062d7e80284dbfd66166f72bb4f6ae) |
| **Fund Escrow (`5.00 USDC`)**              | Confirmed                                 | [`d7636c08...e132fbb97`](https://stellar.expert/explorer/testnet/tx/d7636c0887a23a44e90743f6252f025dfb0cbf35c4f3b50e75a7a7be132fbb97) |
| **PR #1 (`stage:prove-bug`, M1 20%)**      | `ACCEPTED` · `1.00 USDC` gross released   | [`0dc14e23...4e0af6efa`](https://stellar.expert/explorer/testnet/tx/0dc14e237521298cc177e306a15d94fd9fa22448b69fa350b629db44e0af6efa) |
| **PR #2 (`stage:fix-bug`, Tampered test)** | **`422 TEST_HASH_MISMATCH`** (`0` payout) | Blocked off-chain before signing                                                                                                      |
| **PR #3 (`stage:fix-bug`, M2 80%)**        | `ACCEPTED` · `4.00 USDC` gross released   | [`baf52c49...4eac2197f`](https://stellar.expert/explorer/testnet/tx/baf52c49cf0572e7917ecd3edefb925d410498a48b496bb029e6fe54eac2197f) |

## Try it in a few minutes

1. **Inspect the public showcase (no login).** Open [buruu.vercel.app/bounties/demo-showcase](https://buruu.vercel.app/bounties/demo-showcase) to inspect a verified Stellar Testnet dual-payout escrow (`CCYCJRG2...JVW2UJ`), follow the live Stellar Expert links, and click `Simulate Tampered Hash (422)` in the isolated client sandbox.
2. **Inspect the live GitHub Actions run.** Open [buruu.vercel.app/bounties/9b2215b3-c549-40e0-8b1c-7d3ec7a042f7](https://buruu.vercel.app/bounties/9b2215b3-c549-40e0-8b1c-7d3ec7a042f7) to inspect the completed end-to-end bounty from `rebelchain/buruu-demo-repo` with live Trustless Work V1 indexer state and the full CI delivery log from PR #1 through PR #3.
3. **Deploy your own Testnet escrow.** Visit [buruu.vercel.app/bounties/new](https://buruu.vercel.app/bounties/new), sign in with GitHub via Cavos, activate your Classic USDC trustline, fund the wallet from the [Circle Faucet](https://faucet.circle.com/), and submit the form.
4. **Run locally (`Node.js >= 22.6`).**

   ```bash
   git clone https://github.com/rebelchain/buruu.git && cd buruu
   cp .env.example .env.local && npm ci && npm run dev
   ```

## Built with

| Layer                        | Technology & pinned version                                                                                                                             |
| :--------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Escrow protocol**          | Trustless Work V1 Multi-Release Escrow (`https://dev.api.trustlesswork.com`)                                                                            |
| **Wallet & onboarding**      | Cavos `@cavos/kit` `0.7.1` (GitHub OAuth, sponsored Stellar `G...`, `signXdr`)                                                                          |
| **Blockchain SDK**           | `@stellar/stellar-sdk` `17.5.0` (Stellar Testnet RPC + Horizon fallback)                                                                                |
| **Framework & UI**           | Next.js `15.5.29` (App Router + Vercel Functions), React `19.3.1`, TypeScript `5.9.3`, Tailwind CSS `4.3.5`, `motion` `15.0.2`, `lucide-react` `1.91.0` |
| **Persistence & validation** | Turso / SQLite `@libsql/client` `0.18.0`, Zod `3.25.76`                                                                                                 |
| **CI & verification**        | GitHub Actions, Vitest `3.2.7`, Node.js `24`                                                                                                            |

## Codemap

```text
src/app/api/                    Next.js Route Handlers (bounties, deploy, fund, webhooks/ci-proof, health)
src/lib/trustless-work/         Trustless Work V1 client, payload builders, 10s TTL indexer cache
src/lib/ci-verifier/            Timing-safe HMAC-SHA256 verifier & deterministic 3-step CI Attestor
src/lib/stellar/                Classic USDC trustline checker (Stellar RPC -> Horizon fallback)
src/lib/bounties/               Bounty lifecycle orchestration & Zod schemas
src/lib/db/                     SQLite / Turso libSQL schema & idempotent delivery ledger
src/components/                 Cavos wallet provider, bounty board, detail view, interactive motion stage
examples/demo-repo/             Target TypeScript repo with intentional bug & GitHub Actions workflow
tests/red/ & tests/unit/        6 Red-Green core invariant tests + 9 lifecycle, env, and E2E tests
```

## Verify it yourself

Run the offline deterministic verification suite (zero wallet, zero API keys, zero network required):

```bash
bash scripts/verify.sh
```

Executes 5 checks and prints `ALL CHECKS PASSED (5/5)`: TypeScript `typecheck`, `15/15` Vitest tests, deterministic M1 `FAIL` (`-50 !== 0`) in [examples/demo-repo](examples/demo-repo/README.md), Next.js production build, and [check-hygiene.mjs](scripts/check-hygiene.mjs).

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) - System topology, on-chain and off-chain trust boundary, state transitions, and timeout fallbacks.
- [docs/SECURITY.md](docs/SECURITY.md) - Threat model, least-privilege key split, verified Red-Green test counts, and audit disclaimer.
- [docs/LIMITS.md](docs/LIMITS.md) - What runs live on Stellar Testnet today versus simulated sandbox controls and out-of-scope items.
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) - Step-by-step 3-minute judge reproduction guide for live Vercel and local verification.
- [AI_USAGE.md](AI_USAGE.md) - Zero-runtime-LLM confirmation and development AI disclosure.

## License

MIT License. See [LICENSE](LICENSE).

_Security notice: Tested by the team on Stellar Testnet and offline Red-Green test suites; not externally audited._
