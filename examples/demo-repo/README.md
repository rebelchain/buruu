# Buruu demo target repository

This folder is the reference copy for a separate public GitHub repository (for example, `buruu-demo-repo`) used to demonstrate live GitHub Actions CI verification against Buruu.

## Intentional bug

`src/discount.js` applies `quantity` instead of a flat `10` as the bulk discount percentage when `quantity >= 10`, producing `-200` instead of `900` for `applyBulkDiscount(1000, 120)`.

## Setup in a separate GitHub repo

1. Push the contents of `examples/demo-repo/` to a new public GitHub repository.
2. Add repository Secrets:
   - `BURUU_WEBHOOK_URL`: Your deployed Buruu base URL (e.g. `https://buruu.vercel.app`)
   - `GITHUB_WEBHOOK_SECRET`: Must match `GITHUB_WEBHOOK_SECRET` in Buruu `.env.local` / Vercel
3. Add repository Variable:
   - `BURUU_BOUNTY_ID`: The funded bounty ID created in Buruu
4. **PR #1 (Bug Prover, Milestone 1 - 20%):** Open a PR containing `test/discount.test.js`. GitHub Actions runs `npm test` (`FAIL`), hashes `test/discount.test.js`, and POSTs signed `PROVE_BUG` proof to Buruu.
5. **PR #2 (Bug Fixer, Milestone 2 - 80%):** Keep `test/discount.test.js` byte-for-byte identical and fix `const discountPct = 10;` in `src/discount.js`. GitHub Actions runs `npm test` (`PASS`) with the identical SHA-256 hash and POSTs signed `FIX_BUG` proof to Buruu.
