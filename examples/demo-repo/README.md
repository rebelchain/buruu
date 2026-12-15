# Buruu demo target repository

Minimal zero-dependency TypeScript/Node 24 repository used to demonstrate Buruu's deterministic dual-payout bug bounty flow on Stellar Testnet.

## Intentional bug (Issue #1)

`src/pricing.ts` computes `subtotal - (subtotal * discountPct) / 100` without clamping percentages above `100%`, returning `-50` for `calculateTotal(100, 150)` instead of `0`.

## Running the reproduction test locally

Requires Node.js `>= 22.6` (verified on `v24.14.0`):

```bash
cd examples/demo-repo
npm test
```

Expected initial result: **FAIL** (`-50 !== 0`), proving the bug for Milestone 1 (20% USDC to Bug Prover) and locking the SHA-256 digest of `tests/pricing.repro.test.ts`.

## Wiring GitHub Actions (Path B live Stellar Testnet)

Configure the following in your GitHub repository settings:

- **Repository Variable `BURUU_WEBHOOK_URL`:** `https://<your-buruu-host>/api/webhooks/ci-proof`
- **Repository Variable `BURUU_BOUNTY_ID`:** UUID of the funded bounty in Buruu
- **Repository Secret `BURUU_WEBHOOK_SECRET`:** Shared HMAC-SHA256 secret matching `GITHUB_WEBHOOK_SECRET` on the Buruu server

### PR lifecycle

1. **Milestone 1 (`PROVE_BUG`):** Open a PR adding `tests/pricing.repro.test.ts` with label `stage:prove-bug`. CI observes `FAIL`, hashes the test file, and posts an HMAC-signed proof to Buruu (unlocking 20% USDC).
2. **Milestone 2 (`FIX_BUG`):** Open a PR fixing `src/pricing.ts` (without modifying `tests/pricing.repro.test.ts`) with label `stage:fix-bug`. CI observes `PASS` with an identical SHA-256 digest and unlocks 80% USDC. Any PR that edits the test file is rejected with `422 TEST_HASH_MISMATCH`.
