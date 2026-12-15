# Demo script (3-minute judge reproduction guide)

This guide covers the **60-second live Vercel verification (Path A)**, **live Stellar Testnet bounty creation + GitHub Actions PR flow (Path B)**, and **offline deterministic verification (`bash scripts/verify.sh`)**.

## Path A: 60-second judge verification on live Vercel (no login required)

Open `https://buruu.vercel.app` to confirm the `Stellar Testnet` badge, the four protocol marks (`Trustless Work`, `Cavos`, `GitHub Actions`, `Stellar`), and the `#how-it-works` 4-stage interactive settlement flow with the live PR diff strip. Click stage `03 Tamper Guard (422)` to see how a modified test hash is rejected before Milestone 2 release.

Open `https://buruu.vercel.app/bounties/9b2215b3-c549-40e0-8b1c-7d3ec7a042f7` to inspect the live completed bounty from [rebelchain/buruu-demo-repo](https://github.com/rebelchain/buruu-demo-repo) (`5.00 USDC`, 20% Prover and 80% Fixer). On Stellar Expert (Testnet), the escrow contract is [`CDFQIEZMORXKX4MP3VYGDIEK2D4QXJNRJSZH5AVFR5YQTLWT4LAMFEQ3`](https://stellar.expert/explorer/testnet/contract/CDFQIEZMORXKX4MP3VYGDIEK2D4QXJNRJSZH5AVFR5YQTLWT4LAMFEQ3), deploy tx [`c167194e...72bb4f6ae`](https://stellar.expert/explorer/testnet/tx/c167194ed791fcf5d460d607a35082d98e062d7e80284dbfd66166f72bb4f6ae), fund tx [`d7636c08...e132fbb97`](https://stellar.expert/explorer/testnet/tx/d7636c0887a23a44e90743f6252f025dfb0cbf35c4f3b50e75a7a7be132fbb97), PR #1 M1 20% release [`0dc14e23...4e0af6efa`](https://stellar.expert/explorer/testnet/tx/0dc14e237521298cc177e306a15d94fd9fa22448b69fa350b629db44e0af6efa), PR #2 tamper rejection `REJECTED · TEST_HASH_MISMATCH` in the CI audit log, and PR #3 M2 80% release [`baf52c49...4eac2197f`](https://stellar.expert/explorer/testnet/tx/baf52c49cf0572e7917ecd3edefb925d410498a48b496bb029e6fe54eac2197f). Click `Refresh On-Chain State` to verify live Trustless Work V1 indexer sync.

Open `https://buruu.vercel.app/bounties/demo-showcase` to inspect the pinned verified Stellar Testnet execution (`CCYCJRG2MQZGGX5WXNZ6FHKKTPMJU62DRTXFCKU6V5WVIAQ3NIJVW2UJ`). Click `Simulate Tampered Hash (422)` to confirm an isolated `Simulated Verdict: 422 TEST_HASH_MISMATCH` preview renders inside the sandbox without mutating the verified CI audit log, then click `Simulate Matching Fix (200)` to confirm the matching SHA-256 preview.

## Path B: Live Stellar Testnet bounty hunting via UI + GitHub Actions

Visit `https://buruu.vercel.app/bounties/new`, click `Sign in with GitHub` (Cavos), and activate the Classic Testnet USDC trustline (`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`) in the wallet drawer. Fund the Maintainer wallet with Testnet USDC from the [Circle Testnet Faucet](https://faucet.circle.com/) (select Stellar) and keep a small Testnet XLM balance on that `G...` address for Soroban transaction fees.

Submit `/bounties/new` with a target GitHub repository such as [rebelchain/buruu-demo-repo](https://github.com/rebelchain/buruu-demo-repo), then click `Deploy Escrow` (`wallet.signXdr`) and `Fund Escrow` (`wallet.signXdr`) on `/bounties/<uuid>`.

Set `BURUU_BOUNTY_ID=<uuid>` in the target repository's Actions Variables alongside `BURUU_WEBHOOK_URL=https://buruu.vercel.app/api/webhooks/ci-proof` and `BURUU_WEBHOOK_SECRET`. Open a pull request labeled `stage:prove-bug` with a failing reproduction test to release Milestone 1 (20% USDC), open a pull request labeled `stage:fix-bug` that mutates the test to observe `422 TEST_HASH_MISMATCH`, and open a pull request labeled `stage:fix-bug` that fixes production code without modifying the test to release Milestone 2 (80% USDC).

## Offline local verification (`bash scripts/verify.sh`)

```bash
git clone https://github.com/rebelchain/buruu.git
cd buruu
cp .env.example .env.local
npm ci
bash scripts/verify.sh
```

Expected output: `ALL CHECKS PASSED (5/5)` confirming TypeScript typecheck, `14/14` Vitest tests, deterministic M1 `FAIL` (`-50 !== 0`) in [examples/demo-repo](../examples/demo-repo/README.md), Next.js production build, and [check-hygiene.mjs](../scripts/check-hygiene.mjs).
