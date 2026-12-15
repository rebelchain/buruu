import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getDb } from "@/lib/db/client";
import { listBounties, type BountyRecord, type BountyStatus } from "@/lib/db/bounties";
import { getDemoShowcasePayload } from "@/lib/demo-seed";
import { AppHeader } from "@/components/app-header";
import { AppFooter } from "@/components/app-footer";
import { SplitBar } from "@/components/split-bar";
import { SealLockIcon, StatusRing } from "@/components/icons";
import { formatUsdc, truncateMiddle } from "@/lib/format";

export const dynamic = "force-dynamic";

function statusPill(status: BountyStatus): {
  label: string;
  dot: "positive" | "gilt" | "violet" | "neutral";
} {
  switch (status) {
    case "COMPLETED":
      return { label: "Completed", dot: "positive" };
    case "M1_PAID":
      return { label: "M1 Paid", dot: "gilt" };
    case "FUNDED":
      return { label: "Funded", dot: "violet" };
    case "DEPLOYED_UNFUNDED":
      return { label: "Unfunded", dot: "neutral" };
    case "DRAFT":
    default:
      return { label: "Draft", dot: "neutral" };
  }
}

export default async function BountiesBoardPage() {
  let dbBounties: BountyRecord[] = [];
  try {
    const db = await getDb();
    dbBounties = await listBounties(db);
  } catch {
    dbBounties = [];
  }

  const demoPayload = getDemoShowcasePayload();
  const demoShowcase = demoPayload.bounty;
  const liveShowcase =
    dbBounties.find((b) => b.is_demo_showcase === 1) ??
    dbBounties.find((b) => b.status === "COMPLETED") ??
    null;
  const showcase = liveShowcase ?? demoShowcase;
  const showcaseIsSimulated = liveShowcase ? false : demoPayload.isSimulated;

  const ledgerRows: Array<{ bounty: BountyRecord; simulated: boolean }> =
    dbBounties.length > 0
      ? dbBounties.map((b) => ({ bounty: b, simulated: false }))
      : [{ bounty: demoShowcase, simulated: demoPayload.isSimulated }];

  const showcaseTotal = formatUsdc(showcase.total_usdc);
  const showcaseMilestonesSummary =
    showcase.m1_step === "RELEASED" && showcase.m2_step === "RELEASED"
      ? "2/2 milestones settled"
      : showcase.m1_step === "RELEASED"
        ? "M1 settled · M2 pending"
        : "Awaiting CI proof";

  return (
    <div className="flex min-h-screen flex-col text-ink">
      <AppHeader isSimulated={showcaseIsSimulated} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
        {/* Compact Workspace Heading */}
        <section className="mb-4 sm:mb-6">
          <div className="max-w-2xl space-y-1.5">
            <h1 className="text-[1.35rem] font-normal leading-[1.28] tracking-[-0.025em] text-ink sm:text-[1.5rem]">
              CI-verified dual-payout bug bounties
            </h1>
            <p className="text-[0.875rem] leading-[1.55] text-ink-muted sm:text-[0.9rem] sm:leading-[1.6]">
              Lock a failing reproduction test SHA-256 for 20% USDC, then release 80% USDC once the identical test passes on Stellar Testnet.
            </p>
          </div>
        </section>

        {/* Pinned Editorial Showcase Card */}
        <section
          aria-labelledby="showcase-heading"
          data-testid="showcase-card"
          className="gilt-highlight mb-8 rounded-[18px] p-4 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="instrument-tag inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-ink">
                <SealLockIcon className="h-3.5 w-3.5 text-brand-gilt" />
                <span>Pinned Showcase</span>
              </span>
              <span className="instrument-tag inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-ink-muted">
                <StatusRing tone={showcaseIsSimulated ? "gilt" : "positive"} />
                <span>
                  {showcaseIsSimulated
                    ? "Demo Mode · Simulated"
                    : "Live Stellar Testnet Record"}
                </span>
              </span>
            </div>

            <span className="font-mono text-xs text-ink-subtle tabular-nums">
              {showcase.repo_slug}#{showcase.issue_number}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,1fr)] lg:items-end lg:gap-7">
            <div className="min-w-0 space-y-3 sm:space-y-4">
              <div className="space-y-1.5">
                <h2
                  id="showcase-heading"
                  className="text-[1.1rem] font-medium leading-[1.3] tracking-[-0.015em] text-ink sm:text-[1.25rem]"
                >
                  {showcase.title}
                </h2>
                <p className="line-clamp-2 text-[0.875rem] leading-[1.55] text-ink-muted sm:text-[0.9rem] sm:leading-[1.6]">
                  {showcase.description}
                </p>
              </div>

              {/* Clean Hairline Proof Telemetry Row */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line pt-3 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-ink">
                  <SealLockIcon className="h-3.5 w-3.5 shrink-0 text-brand-gilt" />
                  <span className="truncate">
                    sha256:{" "}
                    {showcase.locked_test_sha256
                      ? truncateMiddle(showcase.locked_test_sha256, 10, 8)
                      : "Pending"}
                  </span>
                </span>

                <span className="inline-flex items-center gap-1.5 font-medium text-ink-muted">
                  <StatusRing tone="positive" />
                  <span>{showcaseMilestonesSummary}</span>
                </span>
              </div>
            </div>

            {/* Right: Hairline-Separated Display Figure + Split Bar + Primary CTA */}
            <div className="min-w-0 space-y-3 border-t border-line pt-4 sm:space-y-4 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
                <div className="flex min-w-0 flex-wrap items-baseline gap-1.5">
                  <span
                    className="kpi-metallic text-[clamp(1.75rem,3.2vw,2.35rem)] font-light leading-[1.12] tracking-[-0.03em]"
                    title={showcaseTotal.isCompact ? showcaseTotal.full : undefined}
                  >
                    {showcaseTotal.display}
                  </span>
                  <span className="text-sm text-ink-muted">USDC</span>
                </div>
                <span className="text-[11px] font-medium text-ink-subtle">
                  Trustless Work V1
                </span>
              </div>

              <SplitBar
                totalUsdc={showcase.total_usdc}
                proverPct={showcase.prover_split_pct}
                fixerPct={showcase.fixer_split_pct}
              />

              <Link
                href={`/bounties/${showcase.id}`}
                data-testid="inspect-showcase-btn"
                className="cta-pill inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-action-bg px-5 text-sm font-semibold text-action-ink hover:bg-action-hover"
              >
                <span>Inspect Proof</span>
                <ArrowRight className="cta-arrow h-4 w-4" strokeWidth={1.75} />
              </Link>
            </div>
          </div>
        </section>

        {/* Clean Ledger Table */}
        <section aria-labelledby="ledger-heading" data-testid="bounty-ledger-table">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2
              id="ledger-heading"
              className="text-[1.125rem] font-medium tracking-[-0.015em] text-ink"
            >
              Escrow Ledger
            </h2>
            <span className="text-xs text-ink-subtle tabular-nums">
              {ledgerRows.length} {ledgerRows.length === 1 ? "bounty" : "bounties"}
            </span>
          </div>

          {/* Desktop 1px Hairline Table */}
          <div className="surface-card hidden overflow-hidden rounded-[14px] md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-elevated/80 text-[11px] font-medium uppercase tracking-[0.04em] text-ink-subtle">
                  <th className="px-5 py-3">Bounty</th>
                  <th className="px-4 py-3">Total Escrow</th>
                  <th className="px-4 py-3">Split</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {ledgerRows.map(({ bounty, simulated }) => {
                  const pill = statusPill(bounty.status);
                  return (
                    <tr
                      key={bounty.id}
                      className="transition-[background-color] duration-150 hover:bg-surface-hover/50"
                    >
                      <td className="px-5 py-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-ink-muted tabular-nums">
                              {bounty.repo_slug}#{bounty.issue_number}
                            </span>
                            {simulated && (
                              <span className="instrument-tag inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                                <StatusRing tone="gilt" className="h-2.5 w-2.5" />
                                <span>Simulated</span>
                              </span>
                            )}
                          </div>
                          <p className="font-medium text-ink">{bounty.title}</p>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-medium text-ink tabular-nums">
                        <span title={formatUsdc(bounty.total_usdc).isCompact ? formatUsdc(bounty.total_usdc).full : undefined}>
                          {formatUsdc(bounty.total_usdc).display} USDC
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-ink-muted tabular-nums">
                        {bounty.prover_split_pct}% / {bounty.fixer_split_pct}%
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span className="instrument-tag inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium text-ink">
                          <StatusRing tone={pill.dot} />
                          <span>{pill.label}</span>
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <Link
                          href={`/bounties/${bounty.id}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:text-brand-gilt"
                        >
                          <span>Inspect</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.65} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Hairline Cards (390x844 safe) */}
          <div className="space-y-3 md:hidden">
            {ledgerRows.map(({ bounty }) => {
              const pill = statusPill(bounty.status);
              return (
                <Link
                  key={bounty.id}
                  href={`/bounties/${bounty.id}`}
                  className="surface-card block rounded-[14px] p-4 transition-[background-color] duration-150 hover:bg-surface-hover/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-ink-muted tabular-nums">
                      {bounty.repo_slug}#{bounty.issue_number}
                    </span>
                    <span className="instrument-tag inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium text-ink">
                      <StatusRing tone={pill.dot} />
                      <span>{pill.label}</span>
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">{bounty.title}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs tabular-nums">
                    <span
                      className="font-medium text-ink"
                      title={formatUsdc(bounty.total_usdc).isCompact ? formatUsdc(bounty.total_usdc).full : undefined}
                    >
                      {formatUsdc(bounty.total_usdc).display} USDC ({bounty.prover_split_pct}/{bounty.fixer_split_pct})
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
                      <span>Inspect</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.65} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
