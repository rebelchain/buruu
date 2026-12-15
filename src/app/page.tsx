import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getDemoShowcasePayload } from "@/lib/demo-seed";
import { formatUsdc, truncateMiddle } from "@/lib/format";
import { LandingNavbar } from "@/components/landing-navbar";
import { AppFooter } from "@/components/app-footer";
import { SplitBar } from "@/components/split-bar";
import { HowItWorksInteractive } from "@/components/how-it-works-interactive";
import { LandingFaq } from "@/components/landing-faq";
import { SealLockIcon, StatusRing } from "@/components/icons";
import {
  CavosLogo,
  GitHubLogo,
  StellarLogo,
  TrustlessWorkLogo,
} from "@/components/sponsor-icons";

export default function LandingPage() {
  const { bounty } = getDemoShowcasePayload();
  const totalFormatted = formatUsdc(bounty.total_usdc);

  return (
    <div className="flex min-h-screen flex-col text-ink">
      <LandingNavbar />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-12 px-4 py-8 sm:space-y-14 sm:px-6 sm:py-12">
        {/* Compact Product-First Hero (Asymmetric 2-Column Split) */}
        <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-10">
          <div className="space-y-5">
            <span className="instrument-tag inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-ink-muted">
              <SealLockIcon className="h-3.5 w-3.5 text-brand-gilt" />
              <span>Deterministic CI Escrow · Stellar Testnet</span>
            </span>

            <div className="space-y-3">
              <h1 className="text-[1.85rem] font-normal leading-[1.18] tracking-[-0.03em] text-ink sm:text-[2.45rem]">
                Bug bounties settled by{" "}
                <span className="kpi-metallic whitespace-nowrap font-normal">
                  SHA-256
                </span>{" "}
                <span className="kpi-metallic font-normal">CI proofs</span>.
              </h1>
              <p className="max-w-xl text-[0.95rem] leading-[1.6] text-ink-muted">
                Pay 20% USDC to the contributor who locks a failing reproduction test, then release 80% USDC only when the byte-identical test passes on Stellar Testnet.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/bounties/demo-showcase"
                data-testid="hero-demo-cta"
                className="cta-pill inline-flex min-h-[44px] items-center gap-2 rounded-full bg-action-bg px-5 text-sm font-semibold text-action-ink hover:bg-action-hover"
              >
                <span>Try Demo Proof</span>
                <ArrowRight className="cta-arrow h-4 w-4" strokeWidth={1.85} />
              </Link>

              <Link
                href="/bounties"
                data-testid="hero-open-app-cta"
                className="instrument-btn inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-sm font-medium text-ink"
              >
                <span>Open App</span>
                <ArrowRight className="h-4 w-4 text-ink-muted" strokeWidth={1.65} />
              </Link>
            </div>

            <p className="text-xs text-ink-subtle">
              Zero wallet extension or seed phrase required to inspect the live Demo Mode ledger.
            </p>
          </div>

          {/* Right: Real Product UI Fragment (Live Demo Preview) */}
          <div
            data-testid="hero-product-preview"
            className="gilt-highlight rounded-[18px] p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="instrument-tag inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-ink">
                <StatusRing tone="gilt" />
                <span>Demo Mode · Simulated</span>
              </span>
              <span className="font-mono text-xs text-ink-subtle tabular-nums">
                {bounty.repo_slug}#{bounty.issue_number}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
              <div className="flex items-baseline gap-1.5">
                <span className="kpi-metallic text-[clamp(1.85rem,3vw,2.35rem)] font-light leading-[1.12] tracking-[-0.03em]">
                  {totalFormatted.display}
                </span>
                <span className="text-sm text-ink-muted">USDC</span>
              </div>
              <span className="instrument-tag inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium text-ink">
                <StatusRing tone="positive" />
                <span>2/2 Settled</span>
              </span>
            </div>

            <div className="mt-3.5">
              <SplitBar
                totalUsdc={bounty.total_usdc}
                proverPct={bounty.prover_split_pct}
                fixerPct={bounty.fixer_split_pct}
              />
            </div>

            <div className="mt-4 space-y-2 border-t border-line pt-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <SealLockIcon className="h-3.5 w-3.5 text-brand-gilt" />
                  <span>Locked SHA-256</span>
                </span>
                <code className="font-mono text-ink tabular-nums">
                  {truncateMiddle(bounty.locked_test_sha256 ?? "", 8, 6)}
                </code>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Anti-Tamper Guardrail</span>
                <span className="font-mono text-negative">422 TEST_HASH_MISMATCH</span>
              </div>
            </div>

            <Link
              href="/bounties/demo-showcase"
              className="instrument-btn mt-4 flex min-h-[44px] w-full items-center justify-between rounded-full px-4 text-xs font-medium text-ink"
            >
              <span>Inspect full 3-node proof &amp; tamper sandbox</span>
              <ArrowRight className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
            </Link>
          </div>
        </section>

        {/* Compact Official Sponsor Protocol Strip */}
        <section
          aria-label="Core protocol stack"
          className="border-y border-line-subtle py-5"
        >
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="flex items-center gap-3">
              <div className="instrument-tag flex h-9 w-9 shrink-0 items-center justify-center rounded-lg p-1.5">
                <TrustlessWorkLogo className="h-5 w-auto" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink">Trustless Work V1</p>
                <p className="truncate text-[11px] text-ink-subtle">Multi-Release Escrow</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="instrument-tag flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink">
                <CavosLogo className="h-4 w-auto" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink">Cavos @cavos/kit</p>
                <p className="truncate text-[11px] text-ink-subtle">Seedless GitHub Wallets</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="instrument-tag flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink">
                <GitHubLogo className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink">GitHub Actions</p>
                <p className="truncate text-[11px] text-ink-subtle">HMAC + SHA-256 Attestor</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="instrument-tag flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink">
                <StellarLogo className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink">Stellar Testnet</p>
                <p className="truncate text-[11px] text-ink-subtle">Classic USDC Settlement</p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Animated How It Works */}
        <HowItWorksInteractive />

        {/* Compact Technical FAQ */}
        <LandingFaq />
      </main>

      <AppFooter />
    </div>
  );
}
