# Demo script (3-minute judge reproduction guide)

This guide covers the **60-second live Vercel verification (Path A)**, **live Stellar Testnet bounty creation + GitHub Actions PR flow (Path B)**, and **offline deterministic verification (`bash scripts/verify.sh`)**.

## Path A: 60-second judge verification on live Vercel (no login required)

1. **Landing page (`https://buruu.vercel.app`):**
   - Confirm the `Stellar Testnet` badge, official protocol strip (`Trustless Work`, `Cavos`, `GitHub Actions`, `Stellar`), and `#how-it-works` 4-stage interactive settlement flow and live PR diff strip.
   - Click stage `03 Tamper Guard (422)` to see how modified test hashes are rejected before Milestone 2 release.
2. **Live completed GitHub Actions bounty (`https://buruu.vercel.app/bounties/9b2215b3-c549-40e0-8b1c-7d3ec7a042f7`):**
   - Inspect the live completed bounty from [rebelchain/buruu-demo-repo](https://github.com/rebelchain/buruu-demo-repo) (`5.00 USDC`, 20% Prover / 80% Fixer):
     - Escrow contract: [`CDFQIEZMORXKX4MP3VYGDIEK2D4QXJNRJSZH5AVFR5YQTLWT4LAMFEQ3`](https://stellar.expert/explorer/testnet/contract/CDFQIEZMORXKX4MP3VYGDIEK2D4QXJNRJSZH5AVFR5YQTLWT4LAMFEQ3)
     - Deploy tx: [`c167194e...72bb4f6ae`](https://stellar.expert/explorer/testnet/tx/c167194ed791fcf5d460d607a35082d98e062d7e80284dbfd66166f72bb4f6ae)
     - Fund tx: [`d7636c08...e132fbb97`](https://stellar.expert/explorer/testnet/tx/d7636c0887a23a44e90743f6252f025dfb0cbf35c4f3b50e75a7a7be132fbb97)
     - PR #1 M1 release (20%): [`0dc14e23...4e0af6efa`](https://stellar.expert/explorer/testnet/tx/0dc14e237521298cc177e306a15d94fd9fa22448b69fa350b629db44e0af6efa)
     - PR #2 Tamper guard: `REJECTED · TEST_HASH_MISMATCH` in CI Audit Log
     - PR #3 M2 release (80%): [`baf52c49...4eac2197f`](https://stellar.expert/explorer/testnet/tx/baf52c49cf0572e7917ecd3edefb925d410498a48b496bb029e6fe54eac2197f)
   - Click **Refresh On-Chain State** to verify live Trustless Work V1 indexer sync.
3. **Interactive Tamper Sandbox (`https://buruu.vercel.app/bounties/demo-showcase`):**
   - Inspect the pinned verified Stellar Testnet execution (`CCYCJRG2MQZGGX5WXNZ6FHKKTPMJU62DRTXFCKU6V5WVIAQ3NIJVW2UJ`).
   - Click **Simulate Tampered Hash (422)** and confirm an isolated `Simulated Verdict: 422 TEST_HASH_MISMATCH` preview renders inside the sandbox without mutating the verified CI audit log.
   - Click **Simulate Matching Fix (200)** and confirm an isolated `200` SHA-256 match preview renders inside the sandbox.

## Path B: Live Stellar Testnet bounty hunting via UI + GitHub Actions

1. **Wallet onboarding:** Visit `https://buruu.vercel.app/bounties/new`, click **Sign in with GitHub (Cavos)**, and activate the Classic Testnet USDC trustline (`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`) in the wallet drawer.
2. **Fund Maintainer wallet:** Send Testnet USDC via [Circle Testnet Faucet](https://faucet.circle.com/) (select Stellar) and ensure the Maintainer `G...` address holds a small Testnet XLM balance for Soroban transaction fees.
3. **Create, Deploy, and Fund:** Submit `/bounties/new` with a target GitHub repo (such as [rebelchain/buruu-demo-repo](https://github.com/rebelchain/buruu-demo-repo)), then click **Deploy Escrow** (`wallet.signXdr`) and **Fund Escrow** (`wallet.signXdr`) on `/bounties/<uuid>`.
4. **Trigger GitHub Actions PRs:** Set `BURUU_BOUNTY_ID=<uuid>` in the target repo's Actions Variables (alongside `BURUU_WEBHOOK_URL=https://buruu.vercel.app/api/webhooks/ci-proof` and `BURUU_WEBHOOK_SECRET`), then open:
   - PR labeled `stage:prove-bug` adding a failing reproduction test -> M1 (20% USDC) releases automatically.
   - PR labeled `stage:fix-bug` mutating the test -> rejected with `422 TEST_HASH_MISMATCH`.
   - PR labeled `stage:fix-bug` fixing production code without touching the test -> M2 (80% USDC) releases automatically.

## Offline local verification (`bash scripts/verify.sh`)

```bash
git clone https://github.com/rebelchain/buruu.git
cd buruu
cp .env.example .env.local
npm ci
bash scripts/verify.sh
```

Expected output: `ALL CHECKS PASSED (5/5)` confirming TypeScript typecheck, `14/14` Vitest tests, deterministic M1 `FAIL` (`-50 !== 0`) in [examples/demo-repo](../examples/demo-repo/README.md), Next.js production build, and [check-hygiene.mjs](../scripts/check-hygiene.mjs).
