"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileCode2,
  GitCommitHorizontal,
  GitPullRequest,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  XCircle,
} from "lucide-react";
import type { BountyStatus, MilestoneStep, WebhookDeliveryRecord } from "@/lib/db/bounties";
import type { EscrowSyncStatus } from "@/lib/bounties/service";
import {
  DEMO_LOCKED_SHA256,
  DEMO_TAMPERED_SHA256,
  type BountyDetailPayload,
} from "@/lib/demo-seed";
import { explorerContractUrl, explorerTxUrl } from "@/lib/constants";
import { AppHeader } from "@/components/app-header";
import { CopyChip, truncateMiddle } from "@/components/copy-chip";
import { SplitBar } from "@/components/split-bar";
import { useBuruuWallet } from "@/components/wallet-provider";

function formatUtcTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

function statusMeta(status: BountyStatus): {
  label: string;
  tone: string;
} {
  switch (status) {
    case "COMPLETED":
      return {
        label: "Completed",
        tone: "border-positive/30 bg-positive/10 text-positive",
      };
    case "M1_PAID":
      return {
        label: "M1 Paid · Awaiting Fix",
        tone: "border-brand-gilt/40 bg-brand-gilt-glow text-brand-gilt",
      };
    case "FUNDED":
      return {
        label: "Funded · Awaiting Proof",
        tone: "border-route-violet/40 bg-route-violet/10 text-route-violet",
      };
    case "DEPLOYED_UNFUNDED":
      return {
        label: "Deployed · Unfunded",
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

function stepLabel(step: MilestoneStep): string {
  switch (step) {
    case "RELEASED":
      return "Released on Stellar";
    case "APPROVED":
      return "Approved · Releasing";
    case "STATUS_CHANGED":
      return "Status Recorded";
    case "PENDING":
    default:
      return "Pending CI Proof";
  }
}

interface BountyDetailViewProps {
  initialData: BountyDetailPayload;
}

export function BountyDetailView({ initialData }: BountyDetailViewProps) {
  const wallet = useBuruuWallet();
  const [data, setData] = useState<BountyDetailPayload>(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [txStage, setTxStage] = useState<
    | null
    | "preparing"
    | "signing"
    | "submitting"
    | "slow"
  >(null);
  const [txError, setTxError] = useState<string | null>(null);
  const [txConfirmed, setTxConfirmed] = useState<{
    action: "deploy" | "fund";
    txHash: string;
    explorerUrl: string;
  } | null>(null);
  const [sandboxNotice, setSandboxNotice] = useState<{
    kind: "rejected" | "accepted";
    title: string;
    detail: string;
  } | null>(null);
  const [simCounter, setSimCounter] = useState(7);
  const [shaCopied, setShaCopied] = useState(false);

  async function handleCopyLockedSha() {
    if (!bounty.locked_test_sha256) return;
    try {
      await navigator.clipboard.writeText(bounty.locked_test_sha256);
      setShaCopied(true);
      setTimeout(() => setShaCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  }

  const { bounty, deliveries, escrowSyncStatus, cachedAt, isSimulated } = data;
  const proverAmount = (bounty.total_usdc * bounty.prover_split_pct) / 100;
  const fixerAmount = (bounty.total_usdc * bounty.fixer_split_pct) / 100;
  const badge = statusMeta(bounty.status);

  const refreshEscrow = useCallback(async () => {
    setIsRefreshing(true);
    setRefreshError(null);

    if (isSimulated) {
      await new Promise((r) => setTimeout(r, 220));
      setData((prev) => ({
        ...prev,
        cachedAt: new Date().toISOString(),
      }));
      setIsRefreshing(false);
      return;
    }

    try {
      const res = await fetch(`/api/bounties/${encodeURIComponent(bounty.id)}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`Refresh failed (${res.status})`);
      }
      const json = (await res.json()) as {
        ok: boolean;
        bounty: BountyDetailPayload["bounty"];
        deliveries: WebhookDeliveryRecord[];
        escrowState: Record<string, unknown> | null;
        escrowSyncStatus: EscrowSyncStatus;
        cachedAt: string;
      };
      if (json.ok) {
        setData({
          bounty: json.bounty,
          deliveries: json.deliveries,
          escrowState: json.escrowState,
          escrowSyncStatus: json.escrowSyncStatus,
          cachedAt: json.cachedAt,
          isSimulated: false,
        });
      }
    } catch (err) {
      setRefreshError(
        err instanceof Error ? err.message : "Could not refresh on-chain state"
      );
    } finally {
      setIsRefreshing(false);
    }
  }, [bounty.id, isSimulated]);

  // Light 15s auto-polling only while waiting for live CI proofs
  useEffect(() => {
    if (isSimulated) return;
    if (bounty.status !== "FUNDED" && bounty.status !== "M1_PAID") return;

    const timer = setInterval(() => {
      void refreshEscrow();
    }, 15_000);
    return () => clearInterval(timer);
  }, [bounty.status, isSimulated, refreshEscrow]);

  function handleSimulateTamper() {
    const prNum = simCounter;
    setSimCounter((n) => n + 1);
    const simulatedRow: WebhookDeliveryRecord = {
      delivery_id: `sim-tamper-${prNum}`,
      bounty_id: bounty.id,
      stage: "FIX_BUG",
      pr_number: prNum,
      commit_sha: `bad${prNum}9f1`,
      test_file_path: bounty.locked_test_path ?? "tests/pricing.repro.test.ts",
      test_sha256: DEMO_TAMPERED_SHA256,
      test_result: "PASS",
      outcome: "REJECTED",
      error_message:
        "422 TEST_HASH_MISMATCH: Test file SHA-256 differs from locked Milestone 1 hash. Milestone 2 release blocked.",
      created_at: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      deliveries: [...prev.deliveries, simulatedRow],
    }));
    setSandboxNotice({
      kind: "rejected",
      title: "Simulated Verdict: 422 TEST_HASH_MISMATCH",
      detail: `PR #${prNum} passed CI by editing the reproduction test. CI Attestor rejected payout because SHA-256 did not match the locked Milestone 1 hash.`,
    });
  }

  function handleSimulateMatch() {
    const prNum = simCounter;
    setSimCounter((n) => n + 1);
    const lockedHash = bounty.locked_test_sha256 ?? DEMO_LOCKED_SHA256;
    const simulatedRow: WebhookDeliveryRecord = {
      delivery_id: `sim-match-${prNum}`,
      bounty_id: bounty.id,
      stage: "FIX_BUG",
      pr_number: prNum,
      commit_sha: `ok${prNum}4c8a`,
      test_file_path: bounty.locked_test_path ?? "tests/pricing.repro.test.ts",
      test_sha256: lockedHash,
      test_result: "PASS",
      outcome: "ACCEPTED",
      error_message: null,
      created_at: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      deliveries: [...prev.deliveries, simulatedRow],
    }));
    setSandboxNotice({
      kind: "accepted",
      title: "Simulated Verdict: 200 SHA-256 Match Verified",
      detail: `PR #${prNum} passed CI with byte-for-byte identical test SHA-256. Eligible for deterministic Milestone 2 (80% USDC) release.`,
    });
  }

  const isMaintainer =
    wallet.isAuthenticated &&
    wallet.address !== null &&
    wallet.address === bounty.maintainer_address;

  async function executeEscrowTx(action: "deploy" | "fund") {
    if (txStage !== null) return;
    if (!wallet.isAuthenticated || !wallet.address) {
      setTxError("Sign in with GitHub via Cavos (top right) using the maintainer wallet first.");
      return;
    }
    if (wallet.address !== bounty.maintainer_address) {
      setTxError(
        `Connected wallet (${truncateMiddle(wallet.address, 5, 4)}) does not match bounty maintainer (${truncateMiddle(bounty.maintainer_address, 5, 4)}).`
      );
      return;
    }

    setTxError(null);
    setTxConfirmed(null);
    setTxStage("preparing");

    const slowTimer = setTimeout(() => {
      setTxStage((prev) => (prev === "submitting" ? "slow" : prev));
    }, 10_000);

    try {
      const prepareRes = await fetch(
        `/api/bounties/${encodeURIComponent(bounty.id)}/${action}/prepare`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ signer: wallet.address }),
        }
      );
      const prepareJson = (await prepareRes.json()) as {
        ok: boolean;
        unsignedTransaction?: string;
        error?: string;
      };
      if (!prepareRes.ok || !prepareJson.ok || !prepareJson.unsignedTransaction) {
        throw new Error(prepareJson.error || `Failed to prepare ${action} XDR`);
      }

      setTxStage("signing");
      const signedXdr = await wallet.signXdr(prepareJson.unsignedTransaction);

      setTxStage("submitting");
      const submitRes = await fetch(
        `/api/bounties/${encodeURIComponent(bounty.id)}/${action}/submit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ signedXdr }),
        }
      );
      const submitJson = (await submitRes.json()) as {
        ok: boolean;
        txHash?: string;
        explorerUrl?: string;
        error?: string;
      };
      if (!submitRes.ok || !submitJson.ok || !submitJson.txHash) {
        throw new Error(submitJson.error || `Failed to submit signed ${action} XDR`);
      }

      setTxConfirmed({
        action,
        txHash: submitJson.txHash,
        explorerUrl: submitJson.explorerUrl ?? explorerTxUrl(submitJson.txHash),
      });
      await refreshEscrow();
    } catch (err) {
      setTxError(
        err instanceof Error
          ? err.message
          : `Transaction ${action} was rejected or failed`
      );
    } finally {
      clearTimeout(slowTimer);
      setTxStage(null);
    }
  }

  const m1Released = bounty.m1_step === "RELEASED";
  const m2Released = bounty.m2_step === "RELEASED";
  const hasLockedHash = Boolean(bounty.locked_test_sha256);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <AppHeader isSimulated={isSimulated} />

      <main className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-5">
        {/* Top Breadcrumb & Bounty Identity (compact vertical rhythm for above-the-fold) */}
        <div className="mb-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <Link
                href="/"
                className="inline-flex min-h-[32px] items-center gap-1.5 font-medium text-ink-muted transition-colors duration-150 hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.65} />
                <span>All Bounties</span>
              </Link>
              <span className="text-line" aria-hidden="true">/</span>
              <span className="font-mono text-ink-muted tabular-nums">
                {bounty.repo_slug} #{bounty.issue_number}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.tone}`}
              >
                {bounty.status === "COMPLETED" ? (
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                ) : (
                  <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>{badge.label}</span>
              </span>

              <span
                data-testid="record-source-badge"
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  isSimulated
                    ? "border-brand-gilt/40 bg-brand-gilt-glow text-brand-gilt"
                    : "border-positive/30 bg-positive/10 text-positive"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>
                  {isSimulated
                    ? "Demo Mode — Simulated"
                    : "Live Stellar Testnet Record"}
                </span>
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <h1 className="text-[1.35rem] font-light leading-[1.28] tracking-[-0.025em] text-ink sm:text-[1.5rem]">
              {bounty.title}
            </h1>
            <p className="max-w-3xl text-[0.875rem] leading-[1.55] text-ink-muted">
              {bounty.description}
            </p>
          </div>
        </div>

        {/* Asymmetric 2-Column Workspace */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
          {/* LEFT COLUMN: Proof Track, Interactive Tamper Sandbox, CI Audit Log */}
          <div className="min-w-0 space-y-5">
            {/* Horizontal 3-Node Pipeline */}
            <section
              aria-labelledby="pipeline-heading"
              data-testid="milestone-pipeline"
              className="rounded-xl border border-line bg-surface p-5"
            >
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2
                    id="pipeline-heading"
                    className="text-[1.075rem] font-medium tracking-[-0.015em] text-ink"
                  >
                    Deterministic Dual-Milestone Proof
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Milestone 1 locks the failing test SHA-256; Milestone 2 pays only if the identical file passes.
                  </p>
                </div>
                <span className="text-xs text-ink-subtle">
                  Trustless Work V1 Multi-Release
                </span>
              </div>

              {/* 3 Nodes + Directional Connectors */}
              <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.15fr)_auto_minmax(0,1fr)] md:gap-2">
                {/* Node 1: Milestone 1 (Bug Prover 20%) */}
                <div
                  className={`flex flex-col justify-between rounded-xl border p-4 transition-colors duration-200 ${
                    m1Released
                      ? "border-positive/35 bg-surface"
                      : "border-line bg-surface-raised/40"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-brand-gilt">
                        Milestone 1 · {bounty.prover_split_pct}%
                      </span>
                      {m1Released ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-positive"
                          strokeWidth={1.75}
                          aria-label="Milestone 1 released"
                        />
                      ) : (
                        <Clock
                          className="h-4 w-4 shrink-0 text-ink-subtle"
                          strokeWidth={1.65}
                          aria-label="Milestone 1 pending"
                        />
                      )}
                    </div>

                    <div>
                      <h3 className="text-[0.98rem] font-medium tracking-[-0.01em] text-ink">
                        Bug Prover
                      </h3>
                      <p className="mt-0.5 text-sm font-medium text-ink tabular-nums">
                        {proverAmount.toFixed(2)} USDC
                      </p>
                    </div>

                    <p className="text-xs leading-relaxed text-ink-muted">
                      Submits failing reproduction test (<code className="font-mono text-ink">FAIL</code>) via GitHub Actions.
                    </p>
                  </div>

                  <div className="mt-3.5 space-y-1.5 border-t border-line pt-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-ink-subtle">Status</span>
                      <span
                        className={`font-medium ${
                          m1Released ? "text-positive" : "text-ink-muted"
                        }`}
                      >
                        {stepLabel(bounty.m1_step)}
                      </span>
                    </div>
                    <CopyChip
                      label="To"
                      value={bounty.reviewer_address}
                      head={5}
                      tail={4}
                      fullWidth
                    />
                    {bounty.m1_release_tx_hash && (
                      <CopyChip
                        label="Tx"
                        value={bounty.m1_release_tx_hash}
                        head={6}
                        tail={4}
                        explorerUrl={explorerTxUrl(bounty.m1_release_tx_hash)}
                        isSimulated={isSimulated}
                        fullWidth
                      />
                    )}
                  </div>
                </div>

                {/* Connector 1 */}
                <div className="flex items-center justify-center py-0.5 text-route-violet md:py-0">
                  <ArrowDown className="h-4 w-4 md:hidden" strokeWidth={1.75} />
                  <ArrowRight className="hidden h-4 w-4 md:block" strokeWidth={1.75} />
                </div>

                {/* Center Gate: SHA-256 Lock Gate (same --surface, gilt border + subtle halo, zero duplicate hash) */}
                <div
                  data-testid="sha256-lock-gate"
                  className={`flex flex-col justify-between rounded-xl border p-4 transition-colors duration-200 ${
                    hasLockedHash
                      ? "gilt-highlight bg-surface"
                      : "border-line bg-surface"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-brand-gilt">
                        <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>SHA-256 Gate</span>
                      </span>
                      <span className="text-[11px] font-medium text-brand-gilt">
                        {hasLockedHash ? "Locked" : "Unlocked"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                      <FileCode2 className="h-3.5 w-3.5 shrink-0 text-ink-subtle" strokeWidth={1.65} />
                      <code className="truncate font-mono text-ink" title={bounty.locked_test_path ?? ""}>
                        {bounty.locked_test_path ?? "Awaiting M1 test path"}
                      </code>
                    </div>

                    <div className="space-y-1 border-t border-line pt-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-ink-subtle">SHA-256 Digest</span>
                        <div className="flex items-center gap-2">
                          {hasLockedHash && m2Released && (
                            <span className="whitespace-nowrap font-medium text-positive">
                              M1 === M2
                            </span>
                          )}
                          {bounty.locked_test_sha256 && (
                            <button
                              type="button"
                              onClick={() => void handleCopyLockedSha()}
                              aria-label="Copy locked SHA-256 digest"
                              className="inline-flex h-5 items-center gap-1 rounded px-1 text-ink-subtle transition-[background-color] duration-150 hover:bg-surface-hover hover:text-ink"
                            >
                              {shaCopied ? (
                                <>
                                  <Check className="h-3 w-3 text-positive" strokeWidth={1.75} />
                                  <span className="text-[10px] font-medium text-positive">Copied</span>
                                </>
                              ) : (
                                <Copy className="h-3 w-3" strokeWidth={1.6} />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                      <code className="block break-all font-mono text-[11px] leading-relaxed text-ink tabular-nums">
                        {bounty.locked_test_sha256 ??
                          "Locks automatically on first accepted PROVE_BUG webhook."}
                      </code>
                    </div>
                  </div>

                  <p className="mt-3 border-t border-line pt-2.5 text-[11px] leading-snug text-ink-subtle">
                    Any M2 PR altering this test file fails deterministically with 422 TEST_HASH_MISMATCH.
                  </p>
                </div>

                {/* Connector 2 */}
                <div className="flex items-center justify-center py-0.5 text-route-violet md:py-0">
                  <ArrowDown className="h-4 w-4 md:hidden" strokeWidth={1.75} />
                  <ArrowRight className="hidden h-4 w-4 md:block" strokeWidth={1.75} />
                </div>

                {/* Node 2: Milestone 2 (Bug Fixer 80%) */}
                <div
                  className={`flex flex-col justify-between rounded-xl border p-4 transition-colors duration-200 ${
                    m2Released
                      ? "border-positive/35 bg-surface"
                      : "border-line bg-surface-raised/40"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-route-violet">
                        Milestone 2 · {bounty.fixer_split_pct}%
                      </span>
                      {m2Released ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-positive"
                          strokeWidth={1.75}
                          aria-label="Milestone 2 released"
                        />
                      ) : (
                        <Clock
                          className="h-4 w-4 shrink-0 text-ink-subtle"
                          strokeWidth={1.65}
                          aria-label="Milestone 2 pending"
                        />
                      )}
                    </div>

                    <div>
                      <h3 className="text-[0.98rem] font-medium tracking-[-0.01em] text-ink">
                        Bug Fixer
                      </h3>
                      <p className="mt-0.5 text-sm font-medium text-ink tabular-nums">
                        {fixerAmount.toFixed(2)} USDC
                      </p>
                    </div>

                    <p className="text-xs leading-relaxed text-ink-muted">
                      Ships fix so the exact locked test now passes (<code className="font-mono text-ink">PASS</code>).
                    </p>
                  </div>

                  <div className="mt-3.5 space-y-1.5 border-t border-line pt-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-ink-subtle">Status</span>
                      <span
                        className={`font-medium ${
                          m2Released ? "text-positive" : "text-ink-muted"
                        }`}
                      >
                        {stepLabel(bounty.m2_step)}
                      </span>
                    </div>
                    <CopyChip
                      label="To"
                      value={bounty.developer_address}
                      head={5}
                      tail={4}
                      fullWidth
                    />
                    {bounty.m2_release_tx_hash && (
                      <CopyChip
                        label="Tx"
                        value={bounty.m2_release_tx_hash}
                        head={6}
                        tail={4}
                        explorerUrl={explorerTxUrl(bounty.m2_release_tx_hash)}
                        isSimulated={isSimulated}
                        fullWidth
                      />
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Interactive Demo Mode Tamper Sandbox */}
            {(isSimulated || bounty.is_demo_showcase === 1) && (
              <section
                aria-labelledby="sandbox-heading"
                data-testid="demo-tamper-sandbox"
                className="rounded-xl border border-line bg-surface p-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2
                    id="sandbox-heading"
                    className="text-[1.025rem] font-medium tracking-[-0.01em] text-ink"
                  >
                    Test SHA-256 Anti-Tamper Guardrail
                  </h2>
                  <span className="text-xs text-ink-subtle">
                    Local simulation · no wallet required
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Submit a simulated <code className="font-mono text-ink">FIX_BUG</code> webhook to observe how the CI Attestor rejects edited test files.
                </p>

                <div className="mt-3.5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    data-testid="sim-tamper-btn"
                    onClick={handleSimulateTamper}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-negative/35 bg-negative/10 px-4 text-[0.82rem] font-medium text-negative transition-[background-color] duration-200 hover:bg-negative/15"
                  >
                    <ShieldAlert className="h-4 w-4" strokeWidth={1.75} />
                    <span>Simulate Tampered Hash (422)</span>
                  </button>

                  <button
                    type="button"
                    data-testid="sim-match-btn"
                    onClick={handleSimulateMatch}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-positive/35 bg-positive/10 px-4 text-[0.82rem] font-medium text-positive transition-[background-color] duration-200 hover:bg-positive/15"
                  >
                    <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                    <span>Simulate Matching Fix (200)</span>
                  </button>
                </div>

                {sandboxNotice && (
                  <div
                    role="status"
                    className={`mt-4 flex items-start gap-2.5 rounded-lg border p-3.5 text-xs ${
                      sandboxNotice.kind === "rejected"
                        ? "border-negative/35 bg-negative/10 text-negative"
                        : "border-positive/35 bg-positive/10 text-positive"
                    }`}
                  >
                    {sandboxNotice.kind === "rejected" ? (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                    )}
                    <div>
                      <p className="font-medium">{sandboxNotice.title}</p>
                      <p className="mt-0.5 text-ink-muted">{sandboxNotice.detail}</p>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* CI Attestation Audit Log */}
            <section
              aria-labelledby="audit-heading"
              data-testid="ci-audit-log"
              className="rounded-xl border border-line bg-surface p-5 sm:p-6"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2
                    id="audit-heading"
                    className="text-[1.125rem] font-medium tracking-[-0.015em] text-ink"
                  >
                    CI Attestation Audit Log
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Every HMAC-signed webhook delivery recorded against <code className="font-mono text-ink">webhook_deliveries</code>.
                  </p>
                </div>
                <span className="text-xs text-ink-subtle tabular-nums">
                  {deliveries.length} {deliveries.length === 1 ? "delivery" : "deliveries"}
                </span>
              </div>

              {deliveries.length === 0 ? (
                <div className="rounded-lg border border-dashed border-line bg-surface-raised/60 p-6 text-center">
                  <Terminal className="mx-auto h-5 w-5 text-ink-subtle" strokeWidth={1.65} />
                  <p className="mt-2 text-sm font-medium text-ink">
                    No CI proofs received yet
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    Open a pull request with a failing reproduction test in {bounty.repo_slug} to trigger Milestone 1.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-line overflow-hidden rounded-lg border border-line">
                  {deliveries.map((entry) => {
                    const isAccepted = entry.outcome === "ACCEPTED";
                    const hashMatchesLock =
                      bounty.locked_test_sha256 !== null &&
                      entry.test_sha256 === bounty.locked_test_sha256;

                    return (
                      <article
                        key={entry.delivery_id}
                        className="space-y-2.5 bg-surface p-4 transition-colors duration-150 hover:bg-surface-hover/40"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                                isAccepted
                                  ? "border-positive/35 bg-positive/10 text-positive"
                                  : "border-negative/35 bg-negative/10 text-negative"
                              }`}
                            >
                              {isAccepted ? (
                                <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                              ) : (
                                <XCircle className="h-3 w-3" strokeWidth={1.75} />
                              )}
                              <span>{entry.outcome}</span>
                            </span>

                            <span className="rounded-md bg-surface-raised px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
                              {entry.stage}
                            </span>

                            <span className="rounded-md border border-line px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                              CI: {entry.test_result}
                            </span>
                          </div>

                          <time className="text-[11px] text-ink-subtle tabular-nums">
                            {formatUtcTimestamp(entry.created_at)}
                          </time>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-muted">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <GitPullRequest className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.65} />
                            PR #{entry.pr_number}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono">
                            <GitCommitHorizontal className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.65} />
                            {entry.commit_sha.slice(0, 7)}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-ink">
                            <FileCode2 className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.65} />
                            {entry.test_file_path}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-surface-raised px-3 py-2 text-[11px]">
                          <code className="truncate font-mono text-ink" title={entry.test_sha256}>
                            sha256: {truncateMiddle(entry.test_sha256, 12, 10)}
                          </code>
                          {bounty.locked_test_sha256 && (
                            <span
                              className={`shrink-0 font-medium ${
                                hashMatchesLock ? "text-positive" : "text-negative"
                              }`}
                            >
                              {hashMatchesLock
                                ? "Matches M1 Lock"
                                : "Mismatch vs M1 Lock"}
                            </span>
                          )}
                        </div>

                        {entry.error_message && (
                          <div className="flex items-start gap-2 rounded-md border border-negative/30 bg-negative/10 px-3 py-2 text-xs text-negative">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                            <span>{entry.error_message}</span>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* RIGHT STICKY RAIL: Escrow Summary & Contextual Maintainer Action */}
          <aside className="space-y-4 lg:sticky lg:top-[76px] lg:self-start">
            {/* Escrow Summary Card */}
            <section
              aria-labelledby="escrow-summary-heading"
              data-testid="escrow-summary"
              className="rounded-xl border border-line bg-surface p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="escrow-summary-heading"
                  className="text-xs font-medium uppercase tracking-[0.04em] text-ink-subtle"
                >
                  Escrow Summary
                </h2>
                <span className="text-[11px] font-medium text-ink-muted">
                  Classic USDC
                </span>
              </div>

              <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
                <span className="text-[clamp(1.75rem,3vw,2.15rem)] font-light leading-[1.15] tracking-[-0.02em] text-ink">
                  {bounty.total_usdc.toFixed(2)}
                </span>
                <span className="text-sm font-normal text-ink-muted">USDC</span>
              </div>

              <div className="mt-3.5">
                <SplitBar
                  totalUsdc={bounty.total_usdc}
                  proverPct={bounty.prover_split_pct}
                  fixerPct={bounty.fixer_split_pct}
                />
              </div>

              <div className="mt-4 space-y-1.5 border-t border-line pt-3.5">
                {bounty.contract_id ? (
                  <CopyChip
                    label={isSimulated ? "Contract (Sim)" : "Contract"}
                    value={bounty.contract_id}
                    head={7}
                    tail={5}
                    explorerUrl={explorerContractUrl(bounty.contract_id)}
                    isSimulated={isSimulated}
                    fullWidth
                  />
                ) : (
                  <p className="text-xs text-ink-muted">
                    Contract: Not yet deployed
                  </p>
                )}

                <div className="space-y-1 pt-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ink-subtle">Maintainer</span>
                    <code className="font-mono text-ink tabular-nums">
                      {truncateMiddle(bounty.maintainer_address, 5, 4)}
                    </code>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ink-subtle">Dispute Resolver</span>
                    <span className="text-ink-muted">Maintainer wallet</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ink-subtle">Release Signer</span>
                    <span className="text-ink-muted">CI Attestor (server)</span>
                  </div>
                </div>
              </div>

              {/* Indexer Sync Status (Pack C) */}
              <div
                data-testid="escrow-sync-status"
                className="mt-4 space-y-2 border-t border-line pt-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        escrowSyncStatus === "live"
                          ? "bg-positive"
                          : escrowSyncStatus === "unavailable"
                            ? "bg-brand-gilt"
                            : "bg-ink-subtle"
                      }`}
                      aria-hidden="true"
                    />
                    {escrowSyncStatus === "live"
                      ? isSimulated
                        ? "Indexer State (Simulated)"
                        : "Trustless Work V1 Live"
                      : escrowSyncStatus === "unavailable"
                        ? "Indexer Unavailable"
                        : "Not Deployed"}
                  </span>
                </div>

                <p className="text-[11px] text-ink-subtle tabular-nums">
                  As of {formatUtcTimestamp(cachedAt)}
                </p>

                {escrowSyncStatus === "unavailable" && (
                  <div className="flex items-start gap-2 rounded-lg border border-brand-gilt/40 bg-brand-gilt-glow p-2.5 text-xs text-ink">
                    <AlertTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-gilt"
                      strokeWidth={1.75}
                    />
                    <span>
                      On-chain indexer unavailable. Showing last recorded database state.
                    </span>
                  </div>
                )}

                {refreshError && (
                  <p className="text-xs text-negative">{refreshError}</p>
                )}

                <button
                  type="button"
                  data-testid="refresh-escrow-btn"
                  onClick={() => void refreshEscrow()}
                  disabled={isRefreshing}
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border border-line bg-surface-raised px-4 text-xs font-medium text-ink transition-[background-color,border-color] duration-200 hover:bg-surface-hover disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                    strokeWidth={1.75}
                  />
                  <span>
                    {isRefreshing ? "Syncing on-chain..." : "Refresh On-Chain State"}
                  </span>
                </button>
              </div>
            </section>

            {/* Contextual Maintainer Action Card */}
            <section
              aria-labelledby="action-card-heading"
              data-testid="escrow-action-card"
              className="rounded-xl border border-line bg-surface p-5"
            >
              {bounty.status === "DRAFT" && (
                <div className="space-y-4">
                  <div>
                    <h2
                      id="action-card-heading"
                      className="text-[1.05rem] font-medium text-ink"
                    >
                      Step 1: Deploy Escrow
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      Creates a Trustless Work V1 Multi-Release contract on Stellar Testnet via Cavos <code className="font-mono text-ink">wallet.signXdr()</code>.
                    </p>
                  </div>

                  <div className="rounded-lg border border-line bg-surface-raised p-3 text-xs space-y-1.5">
                    <p className="font-medium text-ink">Pre-signature summary</p>
                    <p className="text-ink-muted">
                      Asset: Classic Testnet USDC · Total: {bounty.total_usdc.toFixed(2)} USDC
                    </p>
                    <p className="text-ink-muted">
                      Milestones: {proverAmount.toFixed(2)} USDC (M1) / {fixerAmount.toFixed(2)} USDC (M2)
                    </p>
                    <p className="text-ink-subtle">
                      Contract parameters and receivers are immutable once deployed.
                    </p>
                  </div>

                  {txError && (
                    <div className="flex items-start gap-2 rounded-lg border border-negative/35 bg-negative/10 p-3 text-xs text-negative">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span>{txError}</span>
                    </div>
                  )}

                  {txStage && (
                    <div className="flex items-center gap-2 rounded-lg border border-brand-gilt/40 bg-brand-gilt-glow p-3 text-xs text-ink">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-gilt" strokeWidth={1.75} />
                      <span>
                        {txStage === "preparing"
                          ? "Preparing Trustless Work XDR..."
                          : txStage === "signing"
                            ? "Awaiting Cavos wallet.signXdr()..."
                            : txStage === "slow"
                              ? "Still confirming on Stellar Testnet..."
                              : "Submitting signed XDR to Stellar Testnet..."}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    data-testid="deploy-escrow-btn"
                    disabled={txStage !== null || isSimulated}
                    onClick={() => void executeEscrowTx("deploy")}
                    className="cta-pill inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-action-bg px-4 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-60"
                  >
                    <span>
                      {isMaintainer ? "Deploy Escrow" : "Sign in as Maintainer to Deploy"}
                    </span>
                    <ArrowRight className="cta-arrow h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              )}

              {bounty.status === "DEPLOYED_UNFUNDED" && (
                <div className="space-y-4">
                  <div>
                    <h2
                      id="action-card-heading"
                      className="text-[1.05rem] font-medium text-ink"
                    >
                      Step 2: Fund Escrow
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      Locks {bounty.total_usdc.toFixed(2)} Testnet USDC into contract {truncateMiddle(bounty.contract_id ?? "", 6, 4)}.
                    </p>
                  </div>

                  <div className="rounded-lg border border-line bg-surface-raised p-3 text-xs space-y-1.5">
                    <p className="font-medium text-ink">Pre-signature summary</p>
                    <p className="text-ink-muted">
                      Transfer: {bounty.total_usdc.toFixed(2)} USDC to escrow contract
                    </p>
                    <p className="text-ink-subtle">
                      Once funded, payouts release automatically upon verified CI webhooks.
                    </p>
                  </div>

                  {txError && (
                    <div className="flex items-start gap-2 rounded-lg border border-negative/35 bg-negative/10 p-3 text-xs text-negative">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span>{txError}</span>
                    </div>
                  )}

                  {txStage && (
                    <div className="flex items-center gap-2 rounded-lg border border-brand-gilt/40 bg-brand-gilt-glow p-3 text-xs text-ink">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-gilt" strokeWidth={1.75} />
                      <span>
                        {txStage === "preparing"
                          ? "Preparing fund-escrow XDR..."
                          : txStage === "signing"
                            ? "Awaiting Cavos wallet.signXdr()..."
                            : txStage === "slow"
                              ? "Still confirming on Stellar Testnet..."
                              : "Submitting signed XDR to Stellar Testnet..."}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    data-testid="fund-escrow-btn"
                    disabled={txStage !== null || isSimulated}
                    onClick={() => void executeEscrowTx("fund")}
                    className="cta-pill inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-action-bg px-4 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-60"
                  >
                    <span>
                      {isMaintainer
                        ? `Fund ${bounty.total_usdc.toFixed(2)} USDC`
                        : "Sign in as Maintainer to Fund"}
                    </span>
                    <ArrowRight className="cta-arrow h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              )}

              {txConfirmed && (
                <div className="mt-4 space-y-2 rounded-lg border border-positive/35 bg-positive/10 p-3 text-xs">
                  <p className="font-medium text-positive">
                    {txConfirmed.action === "deploy"
                      ? "Escrow deployed on Stellar Testnet"
                      : "Escrow funded on Stellar Testnet"}
                  </p>
                  <CopyChip
                    label="Tx"
                    value={txConfirmed.txHash}
                    head={8}
                    tail={6}
                    explorerUrl={txConfirmed.explorerUrl}
                    fullWidth
                  />
                </div>
              )}

              {(bounty.status === "FUNDED" || bounty.status === "M1_PAID") && (
                <div className="space-y-3">
                  <h2
                    id="action-card-heading"
                    className="text-[1.05rem] font-medium text-ink"
                  >
                    {bounty.status === "FUNDED"
                      ? "Awaiting Milestone 1 Proof"
                      : "Awaiting Milestone 2 Fix"}
                  </h2>
                  <p className="text-xs leading-relaxed text-ink-muted">
                    No manual payout button is needed. Configure this <code className="font-mono text-ink">bountyId</code> in <code className="font-mono text-ink">.github/workflows/bounty-verify.yml</code>; state refreshes every 15s.
                  </p>
                  <CopyChip
                    label="ID"
                    value={bounty.id}
                    head={10}
                    tail={6}
                    fullWidth
                  />
                </div>
              )}

              {bounty.status === "COMPLETED" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-positive">
                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                    <h2
                      id="action-card-heading"
                      className="text-[1.05rem] font-medium text-ink"
                    >
                      Both Milestones Settled
                    </h2>
                  </div>
                  <p className="text-xs leading-relaxed text-ink-muted">
                    100% of escrowed USDC ({bounty.total_usdc.toFixed(2)} USDC) has been released deterministically to Bug Prover and Bug Fixer.
                  </p>

                  <div className="space-y-2 pt-1">
                    {bounty.deploy_tx_hash && (
                      <CopyChip
                        label="Deploy"
                        value={bounty.deploy_tx_hash}
                        head={6}
                        tail={4}
                        explorerUrl={explorerTxUrl(bounty.deploy_tx_hash)}
                        isSimulated={isSimulated}
                        fullWidth
                      />
                    )}
                    {bounty.fund_tx_hash && (
                      <CopyChip
                        label="Fund"
                        value={bounty.fund_tx_hash}
                        head={6}
                        tail={4}
                        explorerUrl={explorerTxUrl(bounty.fund_tx_hash)}
                        isSimulated={isSimulated}
                        fullWidth
                      />
                    )}
                  </div>
                </div>
              )}
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}
