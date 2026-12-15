import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { getDb } from "@/lib/db/client";
import { listBounties, type BountyRecord, type BountyStatus } from "@/lib/db/bounties";
import { getDemoShowcasePayload } from "@/lib/demo-seed";
import { AppHeader } from "@/components/app-header";
import { SplitBar } from "@/components/split-bar";
import { truncateMiddle } from "@/lib/format";

export const dynamic = "force-dynamic";

function statusPill(status: BountyStatus): { label: string; tone: string } {
  switch (status) {
    case "COMPLETED":
      return {
        label: "Completed",
        tone: "border-positive/30 bg-positive/10 text-positive",
      };
    case "M1_PAID":
      return {
        label: "M1 Paid",
        tone: "border-brand-gilt/40 bg-brand-gilt-glow text-brand-gilt",
      };
    case "FUNDED":
      return {
        label: "Funded",
        tone: "border-route-violet/40 bg-route-violet/10 text-route-violet",
      };
    case "DEPLOYED_UNFUNDED":
      return {
        label: "Unfunded",
        tone: "border-line bg-surface-raised text-ink-muted",
      };
    case "DRAFT":
    default:
      return {
        label: "Draft",
        tone: "border-line bg-surface-raised text-ink-muted",
      };
  }
}

export default async function HomePage() {
  let dbBounties: BountyRecord[] = [];
  try {
    const db = await getDb();
    dbBounties = await listBounties(db);
  } catch {
    dbBounties = [];
  }

  const demoShowcase = getDemoShowcasePayload().bounty;
  const liveShowcase = dbBounties.find((b) => b.is_demo_showcase === 1) ?? null;
  const showcase = liveShowcase ?? demoShowcase;
  const showcaseIsSimulated = liveShowcase === null;

  const ledgerRows: Array<{ bounty: BountyRecord; simulated: boolean }> =
    dbBounties.length > 0
      ? dbBounties.map((b) => ({ bounty: b, simulated: false }))
      : [{ bounty: demoShowcase, simulated: true }];

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <AppHeader isSimulated={showcaseIsSimulated} />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Compact Workspace Heading */}
        <section className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl space-y-1.5">
            <h1 className="text-[1.35rem] font-light leading-[1.33] tracking-[-0.025em] text-ink sm:text-[1.5rem]">
              CI-verified dual-payout bug bounties
            </h1>
            <p className="text-[0.9rem] leading-[1.6] text-ink-muted">
              Lock a failing reproduction test SHA-256 for 20% USDC, then release 80% USDC once the identical test passes on Stellar Testnet.
            </p>
          </div>

          <Link
            href="/bounties/new"
            className="cta-pill inline-flex min-h-[44px] w-fit items-center gap-2 rounded-full bg-action-bg px-5 text-sm font-semibold text-action-ink hover:bg-action-hover sm:hidden"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            <span>New Bounty</span>
          </Link>
        </section>

        {/* Pinned Editorial Showcase Card */}
        <section
          aria-labelledby="showcase-heading"
          data-testid="showcase-card"
          className="gilt-highlight mb-8 rounded-xl border bg-surface p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-gilt/40 bg-brand-gilt-glow px-2.5 py-1 text-xs font-medium text-brand-gilt">
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Pinned Showcase</span>
              </span>
              <span className="rounded-full border border-line bg-surface-raised px-2.5 py-1 text-xs font-medium text-ink-muted">
                {showcaseIsSimulated
                  ? "Demo Mode — Simulated"
                  : "Live Stellar Testnet Record"}
              </span>
            </div>

            <span className="font-mono text-xs text-ink-subtle tabular-nums">
              {showcase.repo_slug} #{showcase.issue_number}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,1fr)] lg:items-end">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <h2
                  id="showcase-heading"
                  className="text-[1.15rem] font-medium leading-[1.3] tracking-[-0.015em] text-ink sm:text-[1.25rem]"
                >
                  {showcase.title}
                </h2>
                <p className="text-[0.9rem] leading-[1.6] text-ink-muted">
                  {showcase.description}
                </p>
              </div>

              {/* Compact Proof Telemetry Strip */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-brand-gilt/35 bg-brand-gilt-glow px-2.5 py-1 font-mono text-ink">
                  <Lock className="h-3.5 w-3.5 text-brand-gilt" strokeWidth={1.75} />
                  <span>
                    sha256:{" "}
                    {showcase.locked_test_sha256
                      ? truncateMiddle(showcase.locked_test_sha256, 10, 8)
                      : "Pending"}
                  </span>
                </span>

                <span className="inline-flex items-center gap-1 rounded-full border border-positive/30 bg-positive/10 px-2.5 py-1 font-medium text-positive">
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>M1 ({showcase.prover_split_pct}%) {showcase.m1_step}</span>
                </span>

                <span className="inline-flex items-center gap-1 rounded-full border border-positive/30 bg-positive/10 px-2.5 py-1 font-medium text-positive">
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>M2 ({showcase.fixer_split_pct}%) {showcase.m2_step}</span>
                </span>
              </div>
            </div>

            {/* Right: Display Figure + Split Bar + Primary CTA */}
            <div className="space-y-4 rounded-xl border border-line bg-surface-raised/60 p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-2 tabular-nums">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[clamp(1.75rem,3vw,2.25rem)] font-light leading-[1.15] tracking-[-0.02em] text-ink">
                    {showcase.total_usdc.toFixed(2)}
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
          <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-raised text-[11px] font-medium uppercase tracking-[0.04em] text-ink-subtle">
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
                              <span className="rounded-full border border-brand-gilt/40 bg-brand-gilt-glow px-2 py-0.5 text-[10px] font-medium text-brand-gilt">
                                Simulated
                              </span>
                            )}
                          </div>
                          <p className="font-medium text-ink">{bounty.title}</p>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 font-medium text-ink tabular-nums">
                        {bounty.total_usdc.toFixed(2)} USDC
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-ink-muted tabular-nums">
                        {bounty.prover_split_pct}% / {bounty.fixer_split_pct}%
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${pill.tone}`}
                        >
                          {bounty.status === "COMPLETED" ? (
                            <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                          ) : (
                            <Clock className="h-3 w-3" strokeWidth={1.75} />
                          )}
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
            {ledgerRows.map(({ bounty, simulated }) => {
              const pill = statusPill(bounty.status);
              return (
                <Link
                  key={bounty.id}
                  href={`/bounties/${bounty.id}`}
                  className="block rounded-xl border border-line bg-surface p-4 transition-[background-color] duration-150 hover:bg-surface-hover/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-ink-muted tabular-nums">
                      {bounty.repo_slug}#{bounty.issue_number}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${pill.tone}`}
                    >
                      {pill.label}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">{bounty.title}</p>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs tabular-nums">
                    <span className="font-medium text-ink">
                      {bounty.total_usdc.toFixed(2)} USDC ({bounty.prover_split_pct}/{bounty.fixer_split_pct})
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
                      {simulated ? "Inspect Demo" : "Inspect"}
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.65} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
