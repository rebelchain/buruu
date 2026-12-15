# Demo script (3-minute judge reproduction guide)

This guide covers both the **30-second zero-login Demo Mode (Path A)** and the **live Stellar Testnet flow (Path B)**, plus the offline deterministic verification command.

## Prerequisites (local run)

- Node.js `>= 22.6` (verified on `v24.14.0`) and `npm` (`11.9.0`)
- No wallet, no GitHub OAuth app, and no API keys are required for Path A or `bash scripts/verify.sh`.

```bash
git clone https://github.com/rebelchain/buruu.git
cd buruu
cp .env.example .env.local
npm ci
npm run dev
```

Open `http://localhost:3000`.

## Path A: Zero-login judge demo (30 to 60 seconds)

1. **Landing page (`/`):**
   - Confirm the `Stellar Testnet` network badge, official protocol strip (`Trustless Work`, `Cavos`, `GitHub Actions`, `Stellar`), and `#how-it-works` interactive settlement diagram.
   - Click stage `03 Tamper Guard (422)` to observe how a modified test file SHA-256 is blocked before Milestone 2 release.
2. **Bounty board (`/bounties`):**
   - Click **Open App** (or **Try Demo Proof**).
   - Confirm the pinned showcase card displays `100.00 USDC`, the `20%` Bug Prover / `80%` Bug Fixer split bar, and explicit `Demo Mode · Simulated` labeling.
3. **Bounty detail & interactive tamper sandbox (`/bounties/demo-showcase`):**
   - Click **Inspect Proof**.
   - Review the 3-node pipeline (`M1: Bug Prover 20%` -> `SHA-256 Lock Gate` -> `M2: Bug Fixer 80%`) and the `3` chronological entries in the CI Attestation Audit Log.
   - Click **Simulate Tampered Hash (422)**: confirm the sandbox displays `Simulated Verdict: 422 TEST_HASH_MISMATCH` and appends a `REJECTED` row to the audit log (`3 -> 4` rows).
   - Click **Simulate Matching Fix (200)**: confirm the sandbox displays `Simulated Verdict: 200 SHA-256 Match Verified` and appends an `ACCEPTED` row (`4 -> 5` rows).
   - Click **Refresh On-Chain State** to verify clean indexer sync handling without errors.
4. **Create bounty form validation (`/bounties/new`):**
   - Click **+ New Bounty**.
   - Enter an invalid Stellar address (for example `G_NOT_A_VALID_KEY`) and submit to confirm clean inline HTTP `400` validation without console errors.

## Path B: Live Stellar Testnet execution (optional, requires credentials)

### 1. Configure `.env.local`

Fill the server and client variables documented in [.env.example](../.env.example):

- `TRUSTLESS_WORK_API_KEY`: Trustless Work V1 Testnet API key (`https://dev.api.trustlesswork.com`)
- `CI_ATTESTOR_SECRET`: Stellar Testnet `S...` secret key funded with Testnet XLM via Friendbot (`https://friendbot.stellar.org`)
- `GITHUB_WEBHOOK_SECRET`: 32-byte random hex shared secret
- `NEXT_PUBLIC_CAVOS_APP_ID`: Cavos Console App ID (`testnet`)

### 2. Fund Testnet accounts

- Maintainer, Reviewer, and Developer accounts each need an active Classic Testnet USDC trustline (`USDC`, issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`), activated automatically in the UI via Cavos (`wallet.create()` -> `wallet.addTrustline()`).
- Fund the Maintainer `G...` address with Testnet USDC from the [Circle Testnet Faucet](https://faucet.circle.com/) (select Stellar Testnet).

### 3. Run via UI or automated smoke script

- **Via UI:** Sign in with GitHub in the header drawer -> activate USDC trustline -> create a bounty at `/bounties/new` -> click **Deploy Escrow** (`wallet.signXdr`) -> click **Fund Escrow** (`wallet.signXdr`) -> trigger [bounty-verify.yml](../examples/demo-repo/.github/workflows/bounty-verify.yml) on a PR labeled `stage:prove-bug` (M1 20% release) and then `stage:fix-bug` (M2 80% release).
- **Via CLI smoke script:**

```bash
# Preflight check (health + CI_ATTESTOR public key + real demo-repo SHA-256):
node scripts/live-testnet-smoke.mjs

# Full live Testnet E2E (Deploy -> Fund -> M1 20% -> Tamper 422 -> M2 80%):
BURUU_BASE_URL=http://localhost:3000 \
MAINTAINER_SECRET=S... \
REVIEWER_PUBLIC_KEY=G... \
DEVELOPER_PUBLIC_KEY=G... \
node scripts/live-testnet-smoke.mjs --execute
```

Expected live script output:
- `Deployed contractId: C...` and `Deploy tx: https://stellar.expert/explorer/testnet/tx/...`
- `Fund tx: https://stellar.expert/explorer/testnet/tx/...`
- `M1 Release tx (20%): https://stellar.expert/explorer/testnet/tx/...`
- `Tampered FIX_BUG -> HTTP 422 (TEST_HASH_MISMATCH)`
- `M2 Release tx (80%): https://stellar.expert/explorer/testnet/tx/...`

## Offline deterministic verification (`bash scripts/verify.sh`)

```bash
bash scripts/verify.sh
```

Expected output: `ALL CHECKS PASSED (5/5)` confirming TypeScript typecheck, `11/11` Red-Green and unit tests, deterministic M1 `FAIL` (`-50 !== 0`) in [examples/demo-repo](../examples/demo-repo/README.md), Next.js production build, and repository hygiene/secret checks.
