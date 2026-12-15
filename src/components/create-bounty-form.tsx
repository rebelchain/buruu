"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { SplitBar } from "@/components/split-bar";
import { useBuruuWallet } from "@/components/wallet-provider";
import { SealLockIcon } from "@/components/icons";
import { formatUsdc } from "@/lib/format";

export function CreateBountyForm() {
  const router = useRouter();
  const wallet = useBuruuWallet();

  const [repoSlug, setRepoSlug] = useState("rebel/buruu-demo-repo");
  const [issueNumber, setIssueNumber] = useState("1");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [totalUsdc, setTotalUsdc] = useState("100");
  const [proverSplitPct, setProverSplitPct] = useState(20);
  const [maintainerAddress, setMaintainerAddress] = useState("");
  const [reviewerAddress, setReviewerAddress] = useState("");
  const [developerAddress, setDeveloperAddress] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [missingTrustlines, setMissingTrustlines] = useState<string[]>([]);

  // Auto-fill maintainer address when Cavos wallet connects
  useEffect(() => {
    if (wallet.address && !maintainerAddress) {
      setMaintainerAddress(wallet.address);
    }
  }, [wallet.address, maintainerAddress]);

  const fixerSplitPct = 100 - proverSplitPct;
  const parsedUsdc = Number.isFinite(Number(totalUsdc)) && Number(totalUsdc) > 0 ? Number(totalUsdc) : 0;
  const previewTotal = formatUsdc(parsedUsdc);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    setMissingTrustlines([]);

    try {
      const res = await fetch("/api/bounties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoSlug: repoSlug.trim(),
          issueNumber: Number(issueNumber),
          title: title.trim(),
          description: description.trim(),
          totalUsdc: Number(totalUsdc),
          proverSplitPct,
          fixerSplitPct,
          maintainerAddress: maintainerAddress.trim(),
          reviewerAddress: reviewerAddress.trim(),
          developerAddress: developerAddress.trim(),
        }),
      });

      const json = (await res.json()) as {
        ok: boolean;
        bounty?: { id: string };
        error?: string;
        code?: string;
        missingAddresses?: string[];
      };

      if (!res.ok || !json.ok || !json.bounty) {
        if (json.missingAddresses && json.missingAddresses.length > 0) {
          setMissingTrustlines(json.missingAddresses);
        }
        throw new Error(json.error || `Failed to create bounty (${res.status})`);
      }

      router.push(`/bounties/${json.bounty.id}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not create bounty");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen text-ink">
      <AppHeader isSimulated={false} />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 space-y-2">
          <Link
            href="/bounties"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.65} />
            <span>Back to Board</span>
          </Link>
          <h1 className="text-[1.35rem] font-normal leading-[1.28] tracking-[-0.025em] text-ink sm:text-[1.5rem]">
            Create Dual-Payout Bounty
          </h1>
          <p className="max-w-2xl text-[0.9rem] leading-[1.6] text-ink-muted">
            Configure repository metadata, USDC split, and Stellar Testnet receivers. Submitting validates USDC trustlines and creates a draft ready for Trustless Work V1 deployment.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,1fr)]">
          {/* Left: Form */}
          <form
            onSubmit={handleSubmit}
            data-testid="create-bounty-form"
            className="surface-card space-y-5 rounded-[14px] p-5 sm:p-6"
          >
            {errorMsg && (
              <div
                role="alert"
                className="verdict-strip space-y-2 rounded-lg border-l-[3px] border-l-negative p-4 text-xs"
              >
                <div className="flex items-start gap-2 text-negative">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <p className="font-medium">{errorMsg}</p>
                </div>
                {missingTrustlines.length > 0 && (
                  <div className="pl-6 text-ink-muted">
                    <p className="mb-1">
                      Activate Testnet USDC trustlines via Cavos Wallet Drawer for:
                    </p>
                    <ul className="list-disc space-y-0.5 pl-4 font-mono text-[11px] text-ink">
                      {missingTrustlines.map((addr) => (
                        <li key={addr} className="break-all">
                          {addr}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_130px]">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-ink">GitHub Repository</span>
                <input
                  type="text"
                  required
                  value={repoSlug}
                  onChange={(e) => setRepoSlug(e.target.value)}
                  placeholder="owner/repo"
                  className="h-11 w-full rounded-md border border-line bg-surface-raised px-3 font-mono text-sm text-ink placeholder:text-ink-subtle"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-ink">Issue #</span>
                <input
                  type="number"
                  min={1}
                  required
                  value={issueNumber}
                  onChange={(e) => setIssueNumber(e.target.value)}
                  className="h-11 w-full rounded-md border border-line bg-surface-raised px-3 font-mono text-sm text-ink tabular-nums"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink">Bounty Title</span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Fix negative discount calculation in checkout engine"
                className="h-11 w-full rounded-md border border-line bg-surface-raised px-3 text-sm text-ink placeholder:text-ink-subtle"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink">Bug Description</span>
              <textarea
                required
                minLength={3}
                maxLength={2000}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe expected behavior, reproduction scope, and acceptance criteria..."
                className="w-full rounded-md border border-line bg-surface-raised p-3 text-sm text-ink placeholder:text-ink-subtle"
              />
            </label>

            {/* USDC & Split */}
            <div className="grid grid-cols-1 gap-4 border-t border-line pt-5 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-ink">Total Bounty (Testnet USDC)</span>
                <input
                  type="number"
                  min={1}
                  max={10000000}
                  step="0.01"
                  required
                  value={totalUsdc}
                  onChange={(e) => setTotalUsdc(e.target.value)}
                  className="h-11 w-full rounded-md border border-line bg-surface-raised px-3 font-mono text-sm text-ink tabular-nums"
                />
              </label>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-medium text-ink">Prover / Fixer Split</span>
                  <span className="font-mono text-ink-muted">
                    {proverSplitPct}% / {fixerSplitPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={50}
                  step={5}
                  value={proverSplitPct}
                  onChange={(e) => setProverSplitPct(Number(e.target.value))}
                  aria-label="Bug Prover split percentage"
                  className="buruu-range h-11 w-full cursor-pointer accent-brand-gilt"
                />
              </div>
            </div>

            {/* 3 Stellar G... Addresses */}
            <div className="space-y-4 border-t border-line pt-5">
              <h2 className="text-sm font-medium text-ink">
                Stellar Testnet Participants (Classic G... Addresses)
              </h2>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-ink">
                  Maintainer Address (Deployer &amp; Dispute Resolver)
                </span>
                <input
                  type="text"
                  required
                  value={maintainerAddress}
                  onChange={(e) => setMaintainerAddress(e.target.value)}
                  placeholder="G..."
                  className="h-11 w-full rounded-md border border-line bg-surface-raised px-3 font-mono text-xs text-ink placeholder:text-ink-subtle"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-ink">
                  Bug Prover / Reviewer Address (Milestone 1 · {proverSplitPct}%)
                </span>
                <input
                  type="text"
                  required
                  value={reviewerAddress}
                  onChange={(e) => setReviewerAddress(e.target.value)}
                  placeholder="G..."
                  className="h-11 w-full rounded-md border border-line bg-surface-raised px-3 font-mono text-xs text-ink placeholder:text-ink-subtle"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-ink">
                  Bug Fixer / Developer Address (Milestone 2 · {fixerSplitPct}%)
                </span>
                <input
                  type="text"
                  required
                  value={developerAddress}
                  onChange={(e) => setDeveloperAddress(e.target.value)}
                  placeholder="G..."
                  className="h-11 w-full rounded-md border border-line bg-surface-raised px-3 font-mono text-xs text-ink placeholder:text-ink-subtle"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <p className="text-xs text-ink-subtle">
                Server verifies authorized Testnet USDC trustlines before saving draft.
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="cta-pill inline-flex min-h-[44px] items-center gap-2 rounded-full bg-action-bg px-6 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                    <span>Checking USDC trustlines...</span>
                  </>
                ) : (
                  <>
                    <span>Create Draft Bounty</span>
                    <ArrowRight className="cta-arrow h-4 w-4" strokeWidth={1.75} />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Right: Live Escrow Preview */}
          <aside className="space-y-5 lg:sticky lg:top-[84px] lg:self-start">
            <section className="surface-card rounded-[14px] p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-medium uppercase tracking-[0.04em] text-ink-subtle">
                  Live Escrow Preview
                </h2>
                <span className="text-[11px] font-medium text-ink-muted">
                  Trustless Work V1
                </span>
              </div>

              <div className="mt-2 flex min-w-0 flex-wrap items-baseline gap-2 tabular-nums">
                <span
                  className="kpi-metallic text-[clamp(1.75rem,3.2vw,2.35rem)] font-light leading-[1.12] tracking-[-0.03em]"
                  title={previewTotal.isCompact ? previewTotal.full : undefined}
                >
                  {previewTotal.display}
                </span>
                <span className="text-sm text-ink-muted">USDC</span>
              </div>

              <div className="mt-4">
                <SplitBar
                  totalUsdc={parsedUsdc}
                  proverPct={proverSplitPct}
                  fixerPct={fixerSplitPct}
                />
              </div>

              <div className="mt-5 space-y-2 border-t border-line pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-ink-subtle">Approver &amp; Release Signer</span>
                  <span className="font-medium text-ink">CI Attestor (server)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-subtle">Dispute Resolver</span>
                  <span className="font-medium text-ink">Maintainer wallet</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-subtle">Platform Fee</span>
                  <span className="font-mono text-ink">0%</span>
                </div>
              </div>
            </section>

            <section className="surface-card rounded-[14px] p-5 text-xs text-ink-muted space-y-2">
              <div className="flex items-center gap-1.5 font-medium text-ink">
                <SealLockIcon className="h-3.5 w-3.5 text-brand-gilt" />
                <span>Next steps after creating draft</span>
              </div>
              <ol className="list-decimal space-y-1 pl-4 leading-relaxed">
                <li>Review pre-signature summary and click Deploy Escrow via Cavos.</li>
                <li>Fund the deployed Soroban escrow contract with Testnet USDC.</li>
                <li>Copy the bounty ID into GitHub Actions to enable automatic M1 &amp; M2 releases.</li>
              </ol>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
