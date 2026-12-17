# Security

> **Audit disclaimer:** Tested by the team on Stellar Testnet and offline Red-Green test suites; not externally audited. Do not deploy to Stellar Mainnet or fund with real value without an independent security review.

## Trust boundary and least-privilege key model

Buruu splits signing authority across two boundaries so neither the browser nor the backend attestor holds unchecked control over funds.

The Maintainer wallet inside Cavos `@cavos/kit` controls escrow creation (`signer`), funding (`signer`), `platformAddress`, and `disputeResolver`. Maintainer keys stay inside Cavos embedded wallet isolation, and the Buruu server never sees maintainer private keys.

The server-only `CI_ATTESTOR_SECRET` holds only `approver`, `serviceProvider`, and `releaseSigner` on deployed escrows. It never holds maintainer funds, never holds `disputeResolver`, and only signs `unsignedTransaction` envelopes returned by Trustless Work V1 for verified milestone transitions.

Server-only environment variables (`TRUSTLESS_WORK_API_KEY`, `CI_ATTESTOR_SECRET`, `GITHUB_WEBHOOK_SECRET`, `DATABASE_AUTH_TOKEN`, `DATABASE_URL`) stay inside Next.js Server Components, Route Handlers, and server library modules. Client components (`"use client"`) read only public `NEXT_PUBLIC_CAVOS_*` variables, enforced on every build by [check-hygiene.mjs](../scripts/check-hygiene.mjs).

## Threat model

| Asset / invariant | Threat / attack vector | Mitigation & code pointer | Residual risk |
| :--- | :--- | :--- | :--- |
| **Escrow milestone payouts (20% / 80% USDC)** | Forged webhook request spoofing CI `FAIL` or `PASS` to trigger unauthorized releases | Timing-safe HMAC-SHA256 verification (`crypto.timingSafeEqual`) on raw request body via `X-Buruu-Signature-256` before any DB write or upstream call; rejects with `401 UNAUTHORIZED`. ([hmac.ts](../src/lib/ci-verifier/hmac.ts), [route.ts](../src/app/api/webhooks/ci-proof/route.ts)) | Compromise of repo-scoped `GITHUB_WEBHOOK_SECRET` allows forged payloads until rotated (GitHub App OIDC JWT attestation is out of hackathon scope). |
| **Reproduction test integrity** | Fixer PR edits, weakens, or deletes the failing test, or hijacks `package.json` `"test"` script so CI reports `PASS` without fixing the bug | Milestone 1 locks `locked_test_path` and 64-char hex `locked_test_sha256` on `FAIL`. Milestone 2 requires `PASS`, matching `testFilePath`, and byte-for-byte `testSha256 === locked_test_sha256`; mismatches return `422 TEST_HASH_MISMATCH` with zero Trustless Work calls. The demo workflow invokes `node --test "$TEST_FILE_PATH"` directly instead of trusting PR head `npm test`. ([attestor.ts](../src/lib/ci-verifier/attestor.ts), [bounty-verify.yml](../examples/demo-repo/.github/workflows/bounty-verify.yml)) | Other PR head files (such as `package.json` module config or imported production code) still run in the CI job, and the attestor does not inspect semantics outside the hashed test file. |
| **Single execution & concurrency guard** | Replay attack, duplicate delivery ID, or parallel webhook deliveries with distinct delivery IDs racing to trigger double payout | Atomic `webhook_deliveries.delivery_id` primary-key deduplication (`409 DUPLICATE_DELIVERY`) with honest default `outcome = "PROCESSING"` (only updated to `ACCEPTED` after `RELEASED`), plus atomic per-bounty milestone optimistic lock (`acquireMilestoneLock` using `PROCESSING_<CHECKPOINT>` with `rowsAffected === 1` and `90s` stale-lock TTL; concurrent losers return `409 CONCURRENT_PROCESSING` or `MILESTONE_ALREADY_CLAIMED` and record `REJECTED` with zero Trustless Work calls). ([bounties.ts](../src/lib/db/bounties.ts), [attestor.ts](../src/lib/ci-verifier/attestor.ts)) | Idempotency and milestone locks rely on shared SQLite/Turso storage; if a worker hard-crashes without releasing its lock, retries must wait up to the `90s` stale TTL before taking over. |
| **Bounty creation abuse & input bounds** | Flood of `POST /api/bounties` requests or oversized/unbounded payload values | In-memory per-IP rate limit on `POST /api/bounties` (`10` requests per `60s`, returning `429 RATE_LIMITED` + `Retry-After`) and strict Zod bounds (`repoSlug` <= `100` chars, `title` <= `160`, `description` <= `2000`, `totalUsdc` finite positive `<= 1,000,000`). ([route.ts](../src/app/api/bounties/route.ts), [service.ts](../src/lib/bounties/service.ts)) | The rate limiter is in-memory per serverless process and does not synchronize across multiple replicas. |
| **Escrow asset & XDR signing integrity** | Passing wrong asset address (SAC `C...` instead of Classic issuer `G...`), mutating XDR before signing, or unauthorized deploy/fund caller | `buildDeployMultiReleasePayload` enforces Classic USDC issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` and `proverSplitPct + fixerSplitPct === 100`. Signers check `signer === bounty.maintainer_address` (`403 FORBIDDEN_SIGNER`) and `422 MISSING_USDC_TRUSTLINE` pre-check. `CI_ATTESTOR` signs exact `unsignedTransaction` via `TransactionBuilder.fromXDR(..., Networks.TESTNET)`. ([client.ts](../src/lib/trustless-work/client.ts), [service.ts](../src/lib/bounties/service.ts), [trustline.ts](../src/lib/stellar/trustline.ts)) | Relies on Trustless Work V1 API returning accurate `unsignedTransaction` XDRs for the requested payload. |
| **Partial-failure / timeout recovery** | Upstream Trustless Work API stalls mid-way through the 3-step milestone release | `15s` `AbortController` timeout aborts cleanly with `504 UPSTREAM_TIMEOUT`; `m1_step`/`m2_step` checkpoints (`STATUS_CHANGED`, `APPROVED`, `RELEASED`) persist after each confirmed step so retries resume without duplicating completed steps. ([client.ts](../src/lib/trustless-work/client.ts), [attestor.ts](../src/lib/ci-verifier/attestor.ts)) | Manual or CI retry is required if an upstream timeout leaves a milestone at `STATUS_CHANGED` or `APPROVED`. |
| **Repository & client bundle secrets** | Accidental commit of `.env.local`, Stellar `S...` seeds, local DBs, or server env leaks into `.next/static/` | `.gitignore` excludes `.env.*`, `*.db*`, and private working directories; [check-hygiene.mjs](../scripts/check-hygiene.mjs) runs on every push via [verify.yml](../.github/workflows/verify.yml) to block tracked secrets, private files, and server env names in client files or `.next/static/`. | Local developer `.env.local` files remain the operator's responsibility outside git. |

## Verified Red-Green tests and QA evidence

All counts below were observed directly after commit `02b3dce` on `2026-12-17`:

| Verification command | Scope | Observed result |
| :--- | :--- | :--- |
| `npm run typecheck` | Strict TypeScript (`tsc --noEmit`) | `PASS` (`0` errors) |
| `npm test` | Red-Green invariants ([core-invariants.test.ts](../tests/red/core-invariants.test.ts)), lifecycle/trustline/fallback ([bounty-lifecycle.test.ts](../tests/unit/bounty-lifecycle.test.ts)), full demo-repo flow ([demo-repo-flow.test.ts](../tests/unit/demo-repo-flow.test.ts)), env config guard ([env-config.test.ts](../tests/unit/env-config.test.ts)) | `PASS` (`4` test files, `15` tests, `15` passed, `0` failed, `0` skipped) |
| `npm --prefix examples/demo-repo test` | Deterministic Milestone 1 bug reproduction on [pricing.repro.test.ts](../examples/demo-repo/tests/pricing.repro.test.ts) | `PASS` (reproduces expected `FAIL`: `-50 !== 0`) |
| `npm run build` | Next.js `15.5.29` production build + ESLint/type checks | `PASS` (`9/9` static pages, `14` routes compiled) |
| `node scripts/check-hygiene.mjs` | Tracked files, secret patterns, `"use client"` & `.next/static/` bundle scan, markdown links, overclaim check | `PASS` (`73` tracked files scanned, `0` violations; `0` secret matches across `.next/static/` text bundle files) |
| `bash scripts/verify.sh` | Full deterministic 5-check verifier | `ALL CHECKS PASSED (5/5)` |
| Live deployed E2E (`https://buruu.vercel.app`) | Logged-out Desktop (`1440x900`) & Mobile (`390x844`) across `/`, `/bounties`, `/bounties/demo-showcase`, `/bounties/9b2215b3-c549-40e0-8b1c-7d3ec7a042f7`, `/bounties/new` | `PASS` (`0` `console.error`, `0` uncaught `pageerror`, `0` unexpected HTTP `>= 400`, `0px` mobile overflow, `Trustless Work V1 Live` indexer sync confirmed) |

### Red-Green negative-control coverage

Each of the 6 core invariants in [core-invariants.test.ts](../tests/red/core-invariants.test.ts) was proven failing (`RED`) via fault injection before the fix turned it `GREEN`:

1. `test_webhook_rejects_invalid_hmac_signature`: confirms `401 UNAUTHORIZED`, zero DB writes, zero upstream calls.
2. `test_milestone2_blocks_tampered_test_sha256`: confirms `422 TEST_HASH_MISMATCH` on a 1-byte test change, leaving `m2_step = "PENDING"`.
3. `test_duplicate_delivery_id_executes_payout_once`: confirms first delivery returns `200` and replay returns `409 DUPLICATE_DELIVERY`.
4. `test_v1_payload_and_exact_xdr_signing_invariants`: confirms Classic USDC issuer enforcement, string `milestoneIndex`, `newEvidence` presence, and unmutated XDR signing + deterministic `txHash`.
5. `test_upstream_timeout_degrades_gracefully_and_preserves_checkpoint`: confirms `504 UPSTREAM_TIMEOUT` via `AbortController`, lock release to `APPROVED`, and clean checkpoint resume.
6. `test_concurrent_prove_bug_deliveries_only_execute_once`: confirms parallel `PROVE_BUG` deliveries with distinct delivery IDs return one `200` (`ACCEPTED`) and one `409` (`CONCURRENT_PROCESSING` / `MILESTONE_ALREADY_CLAIMED`, `REJECTED`), issuing exactly 6 Trustless Work calls instead of 12.

## Not covered in hackathon scope

No independent third-party security audit or formal verification has been performed on the backend orchestration or the underlying Trustless Work V1 Soroban contracts.

Inbound rate limiting and the `10s` indexer cache run per process rather than in a distributed store such as Redis or Upstash across multi-region serverless replicas. Webhook authentication uses a repo-scoped HMAC-SHA256 secret (`GITHUB_WEBHOOK_SECRET`) rather than short-lived GitHub Actions OIDC JWT attestation. The `disputeResolver` role is wired on-chain to the Maintainer's `G...` wallet, but no interactive dispute arbitration UI is included.
