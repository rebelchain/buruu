# AI usage disclosure

## Runtime product behavior: zero AI/LLM in payout decisions

Buruu does **not** call any LLM or AI model at runtime. Escrow deployment, USDC trustline validation, HMAC-SHA256 webhook verification, reproduction test SHA-256 locking, anti-tamper rejection (`422 TEST_HASH_MISMATCH`), and Milestone 1 / Milestone 2 payouts are 100% deterministic TypeScript and GitHub Actions code.

## AI coding assistance during development

AI coding assistants (Antigravity / Gemini coding agents) were used during development for:

- Synthesizing Stellar Testnet, Trustless Work V1, and Cavos `@cavos/kit` integration specifications from official documentation.
- Scaffolding Next.js App Router routes, TypeScript service modules, Vitest Red-Green test suites, and Tailwind CSS UI components.
- Drafting repository hygiene scripts ([check-hygiene.mjs](scripts/check-hygiene.mjs), [verify.sh](scripts/verify.sh)), CI workflow ([verify.yml](.github/workflows/verify.yml)), and curated documentation.

## Human review and deterministic verification

Every critical security and protocol invariant was verified directly by executing code, injecting faults (`RED -> GREEN`), and inspecting live browser/build output rather than trusting generated code:

1. **Red-Green fault injection ([core-invariants.test.ts](tests/red/core-invariants.test.ts)):** All 5 critical guards (invalid HMAC `401`, tampered SHA-256 `422`, duplicate delivery replay `409`, Trustless Work V1 payload + unmutated XDR signing, and `504` upstream timeout checkpoint recovery) were explicitly broken to observe `RED` failures before confirming `14/14` `GREEN` across `4` test files.
2. **Live browser E2E & visual QA:** All 5 routes (`/`, `/bounties`, `/bounties/demo-showcase`, `/bounties/9b2215b3-c549-40e0-8b1c-7d3ec7a042f7`, `/bounties/new`) were verified logged-out on the live production deployment (`https://buruu.vercel.app`) as well as local production builds (`next start`) at Desktop (`1440x900`) and Mobile (`390x844`) with `0` `console.error`, `0` uncaught `pageerror`, and `0px` horizontal overflow.
3. **Secret & client-bundle auditing:** [check-hygiene.mjs](scripts/check-hygiene.mjs) and `bash scripts/verify.sh` verify zero tracked private files, zero secret patterns, and zero server-only env leaks across `src/components/` and compiled `.next/static/` chunks.

## Real issues caught and fixed during development

- **Trustless Work V1 asset address & schema traps:** Caught and enforced that V1 `trustline.address` requires the Classic Testnet USDC issuer `G...` (`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`) rather than the Soroban SAC `C...`, `milestoneIndex` must be a string (`"0"` / `"1"`), `change-milestone-status` requires `newEvidence`, and `approve-milestone` must omit `newFlag`/`approved`.
- **Cavos onboarding sequence & package boundary:** Avoided `@cavos/reserve` (incompatible with Soroban/arbitrary XDR) and pinned `@cavos/kit` `0.7.1` (`>= 0.5.3`) so `wallet.create()` executes before `wallet.addTrustline()`.
- **Legacy boilerplate removal:** Audited and removed unused starter directories (`apps/`, `contracts/`, `tests/red/README.md`) and a duplicate legacy JS demo (`examples/demo-repo/src/discount.js` + `test/discount.test.js`) superseded by the TypeScript pricing flow.

## Demo video audio disclosure

The Build Your Bridge demo video (rendered in a separate Remotion workspace outside this repository) uses synthetic audio generated with ElevenLabs: English voice-over narration (`eleven_multilingual_v2`), four minimal UI sound effects (`eleven_text_to_sound_v3`), and one instrumental ambient background bed (`music_v2_5`, `force_instrumental: true`). All on-screen product screenshots, GitHub pull requests, Stellar Expert records, and `bash scripts/verify.sh` outputs shown in the video are real captures.
