"use client";

import { Bug, Code2, FileCode2, GitPullRequest, ShieldAlert, Terminal } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HashDiffIcon, HashMatchIcon, SealLockIcon } from "@/components/icons";
import {
  CavosLogo,
  GitHubLogo,
  StellarLogo,
  TrustlessWorkLogo,
} from "@/components/sponsor-icons";

export type StageId = "fund" | "prove" | "tamper" | "fix";

interface HowItWorksStageProps {
  stageId: StageId;
  cycle: number;
}

const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HowItWorksStage({ stageId, cycle }: HowItWorksStageProps) {
  const reduced = useReducedMotion() ?? false;
  const animKey = `${stageId}-${cycle}`;

  const isFund = stageId === "fund";
  const isProve = stageId === "prove";
  const isTamper = stageId === "tamper";
  const isFix = stageId === "fix";

  const m1Paid = isProve || isTamper || isFix;
  const m2Paid = isFix;
  const hashLocked = isProve || isTamper || isFix;

  const vaultRemaining = isFund
    ? "5.00"
    : isProve || isTamper
      ? "4.00"
      : "0.00";

  const vaultProgressPct = isFund ? 100 : isProve || isTamper ? 80 : 0;

  return (
    <div
      data-testid="how-it-works-stage"
      className="relative overflow-hidden rounded-2xl border border-line-subtle bg-surface-elevated/65 p-3 sm:p-5"
    >
      {/* TOP LAYER (Option A): Visual 3-Column Settlement Flow Graph with Animated Signal Trails */}
      <div className="relative">
        {/* Desktop Animated Connector Overlay (hidden on mobile) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 960 272"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
        >
          {/* Rail 1: Maintainer (Top-Left) -> Escrow Vault (Top-Center) */}
          <path
            d="M 272 64 C 304 64, 304 72, 336 72"
            fill="none"
            stroke={isFund ? "var(--brand-gilt)" : "var(--line)"}
            strokeWidth={isFund ? 2 : 1.25}
            strokeDasharray="4 4"
            className={isFund && !reduced ? "pipeline-dash" : ""}
          />
          {/* Rail 2: GitHub Actions (Bottom-Left) -> SHA-256 Gate (Bottom-Center) */}
          <path
            d="M 272 208 C 304 208, 304 204, 336 204"
            fill="none"
            stroke={
              isTamper
                ? "var(--negative)"
                : isProve || isFix
                  ? "var(--brand-gilt)"
                  : "var(--line)"
            }
            strokeWidth={isProve || isTamper || isFix ? 2 : 1.25}
            strokeDasharray="4 4"
            className={(isProve || isFix) && !reduced ? "pipeline-dash" : ""}
          />
          {/* Rail 3: Escrow Vault (Top-Center) -> Bug Prover 20% (Top-Right) */}
          <path
            d="M 624 72 C 656 72, 656 64, 688 64"
            fill="none"
            stroke={m1Paid ? "var(--positive)" : "var(--line)"}
            strokeWidth={isProve ? 2 : 1.25}
            strokeDasharray="4 4"
            className={isProve && !reduced ? "pipeline-dash" : ""}
          />
          {/* Rail 4: Escrow Vault (Bottom-Center) -> Bug Fixer 80% (Bottom-Right) */}
          <path
            d="M 624 204 C 656 204, 656 208, 688 208"
            fill="none"
            stroke={
              isFix
                ? "var(--route-violet)"
                : isTamper
                  ? "var(--negative)"
                  : "var(--line)"
            }
            strokeWidth={isFix || isTamper ? 2 : 1.25}
            strokeDasharray="4 4"
            className={isFix && !reduced ? "pipeline-dash" : ""}
          />

          {/* Animated Signal Packets */}
          {!reduced && isFund && (
            <motion.circle
              key={`pkt-fund-${animKey}`}
              r="5"
              fill="var(--brand-gilt)"
              initial={{ cx: 272, cy: 64, opacity: 0 }}
              animate={{ cx: [272, 304, 336], cy: [64, 68, 72], opacity: [0, 1, 1, 0] }}
              transition={{ duration: 1.15, ease: EASE_SMOOTH, repeat: Infinity, repeatDelay: 0.9 }}
            />
          )}

          {!reduced && isProve && (
            <>
              <motion.circle
                key={`pkt-prove-in-${animKey}`}
                r="5"
                fill="var(--brand-gilt)"
                initial={{ cx: 272, cy: 208, opacity: 0 }}
                animate={{ cx: [272, 304, 336], cy: [208, 206, 204], opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.9, ease: EASE_SMOOTH }}
              />
              <motion.circle
                key={`pkt-prove-out-${animKey}`}
                r="5"
                fill="var(--positive)"
                initial={{ cx: 624, cy: 72, opacity: 0 }}
                animate={{ cx: [624, 656, 688], cy: [72, 68, 64], opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.95, delay: 0.75, ease: EASE_SMOOTH }}
              />
            </>
          )}

          {!reduced && isTamper && (
            <motion.circle
              key={`pkt-tamper-${animKey}`}
              r="5.5"
              fill="var(--negative)"
              initial={{ cx: 272, cy: 208, opacity: 0 }}
              animate={{
                cx: [272, 326, 292, 278],
                cy: [208, 204, 206, 208],
                opacity: [0, 1, 1, 0],
              }}
              transition={{ duration: 1.25, ease: EASE_SMOOTH }}
            />
          )}

          {!reduced && isFix && (
            <>
              <motion.circle
                key={`pkt-fix-in-${animKey}`}
                r="5"
                fill="var(--positive)"
                initial={{ cx: 272, cy: 208, opacity: 0 }}
                animate={{ cx: [272, 304, 336], cy: [208, 206, 204], opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.9, ease: EASE_SMOOTH }}
              />
              <motion.circle
                key={`pkt-fix-out-${animKey}`}
                r="5.5"
                fill="var(--route-violet)"
                initial={{ cx: 624, cy: 204, opacity: 0 }}
                animate={{ cx: [624, 656, 688], cy: [204, 206, 208], opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.95, delay: 0.75, ease: EASE_SMOOTH }}
              />
            </>
          )}
        </svg>

        {/* 3-Column Visual Cards */}
        <div className="relative z-10 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)] lg:items-stretch lg:gap-12">
          {/* LEFT COLUMN: Maintainer (Cavos) + GitHub Actions */}
          <div className="flex flex-col justify-between gap-3">
            {/* Node 1: Maintainer · Cavos */}
            <motion.div
              animate={{
                scale: isFund && !reduced ? 1.015 : 1,
                borderColor: isFund ? "var(--brand-gilt)" : "var(--line)",
              }}
              transition={{ duration: 0.35, ease: EASE_SMOOTH }}
              className="flex flex-col justify-between rounded-xl border bg-surface p-3.5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: "var(--matte-gilt-bg)" }}
                  >
                    <CavosLogo className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">
                      Maintainer
                    </p>
                    <p className="truncate font-mono text-[10.5px] text-ink-subtle">
                      Cavos GitHub Wallet
                    </p>
                  </div>
                </div>
                <span
                  style={
                    isFund
                      ? {
                          backgroundColor: "var(--matte-gilt-bg)",
                          color: "var(--matte-gilt-ink)",
                        }
                      : {
                          backgroundColor: "var(--matte-neutral-bg)",
                          color: "var(--matte-neutral-ink)",
                        }
                  }
                  className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                >
                  {isFund ? "-5.00 USDC" : "Funded"}
                </span>
              </div>

              <div className="mt-2.5 flex items-center justify-between rounded-lg bg-surface-raised px-2.5 py-1.5 font-mono text-[10.5px]">
                <span className="text-ink-muted">
                  {isFund ? "wallet.signXdr()" : "disputeResolver"}
                </span>
                <span className="font-medium text-ink">GDNJX...EOH6</span>
              </div>
            </motion.div>

            {/* Node 2: GitHub Actions CI */}
            <motion.div
              animate={{
                scale: (isProve || isTamper || isFix) && !reduced ? 1.015 : 1,
                borderColor: isTamper
                  ? "var(--negative)"
                  : isProve
                    ? "var(--brand-gilt)"
                    : isFix
                      ? "var(--positive)"
                      : "var(--line)",
              }}
              transition={{ duration: 0.35, ease: EASE_SMOOTH }}
              className="flex flex-col justify-between rounded-xl border bg-surface p-3.5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: isTamper
                        ? "var(--matte-negative-bg)"
                        : isFix
                          ? "var(--matte-positive-bg)"
                          : "var(--matte-neutral-bg)",
                      color: isTamper
                        ? "var(--matte-negative-ink)"
                        : isFix
                          ? "var(--matte-positive-ink)"
                          : "var(--ink)",
                    }}
                  >
                    <GitHubLogo className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">
                      GitHub Actions CI
                    </p>
                    <p className="truncate font-mono text-[10.5px] text-ink-subtle">
                      bounty-verify.yml
                    </p>
                  </div>
                </div>
                <span
                  style={
                    isTamper
                      ? {
                          backgroundColor: "var(--matte-negative-bg)",
                          color: "var(--matte-negative-ink)",
                        }
                      : isProve
                        ? {
                            backgroundColor: "var(--matte-gilt-bg)",
                            color: "var(--matte-gilt-ink)",
                          }
                        : isFix
                          ? {
                              backgroundColor: "var(--matte-positive-bg)",
                              color: "var(--matte-positive-ink)",
                            }
                          : {
                              backgroundColor: "var(--matte-neutral-bg)",
                              color: "var(--matte-neutral-ink)",
                            }
                  }
                  className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                >
                  {isFund
                    ? "Armed"
                    : isProve
                      ? "PR #1 · FAIL"
                      : isTamper
                        ? "PR #2 · TAMPER"
                        : "PR #3 · PASS"}
                </span>
              </div>

              <div className="mt-2.5 flex items-center justify-between rounded-lg bg-surface-raised px-2.5 py-1.5 font-mono text-[10.5px]">
                <span className="text-ink-muted">HMAC-SHA256</span>
                <span
                  className={`font-medium ${
                    isTamper
                      ? "text-negative"
                      : isFix
                        ? "text-positive"
                        : "text-ink"
                  }`}
                >
                  {isFund
                    ? "awaiting PR"
                    : isTamper
                      ? "b52ca1...dba39"
                      : "d58517...b124f"}
                </span>
              </div>
            </motion.div>
          </div>

          {/* CENTER COLUMN: Trustless Work V1 Escrow Vault + SHA-256 Caliper Gate */}
          <motion.div
            key={isTamper ? `vault-shake-${animKey}` : "vault-steady"}
            animate={
              isTamper && !reduced
                ? { x: [0, -5, 5, -3, 3, 0] }
                : { x: 0 }
            }
            transition={{ duration: 0.42, ease: "easeOut" }}
            className={`relative flex flex-col justify-between overflow-hidden rounded-xl border bg-surface p-4 shadow-sm ${
              isTamper
                ? "border-negative/60"
                : hashLocked
                  ? "border-brand-gilt"
                  : "border-line"
            }`}
          >
            {/* Subtle Scanning Beam on Prove / Fix */}
            {!reduced && (isProve || isFix) && (
              <motion.div
                key={`scan-beam-${animKey}`}
                initial={{ y: "-100%", opacity: 0 }}
                animate={{ y: "260%", opacity: [0, 0.7, 0] }}
                transition={{ duration: 1.05, ease: "linear" }}
                className="pointer-events-none absolute inset-x-0 top-0 h-14"
                style={{
                  background:
                    "linear-gradient(180deg, transparent, var(--brand-gilt-tint), transparent)",
                }}
              />
            )}

            {/* Vault Header with Trustless Work & Stellar Marks */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-lg"
                  style={{ backgroundColor: "var(--matte-neutral-bg)" }}
                >
                  <TrustlessWorkLogo className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-ink">
                    Trustless Work V1 Escrow
                  </p>
                  <p className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-subtle">
                    <StellarLogo className="h-3 w-3" />
                    <span>Stellar Testnet · Classic USDC</span>
                  </p>
                </div>
              </div>
              <div className="text-right">
                <motion.p
                  key={`vault-bal-${vaultRemaining}`}
                  initial={reduced ? false : { opacity: 0.4, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="font-mono text-base font-semibold tracking-tight text-ink tabular-nums"
                >
                  {vaultRemaining}
                  <span className="ml-1 text-[10px] font-normal text-ink-muted">
                    USDC
                  </span>
                </motion.p>
                <p className="text-[10px] text-ink-subtle">in escrow</p>
              </div>
            </div>

            {/* Animated 20/80 Liquid Split Bar */}
            <div className="my-3 space-y-1.5">
              <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-surface-raised">
                <motion.div
                  initial={false}
                  animate={{ width: `${vaultProgressPct}%` }}
                  transition={{ duration: reduced ? 0.01 : 0.65, ease: EASE_SMOOTH }}
                  className="flex h-full overflow-hidden rounded-full"
                >
                  {!m1Paid && (
                    <div
                      className="h-full shrink-0"
                      style={{
                        width: "20%",
                        backgroundColor: "var(--brand-gilt-mid)",
                      }}
                    />
                  )}
                  {!m2Paid && (
                    <div
                      className="h-full flex-1"
                      style={{ backgroundColor: "var(--route-violet)" }}
                    />
                  )}
                </motion.div>
              </div>
              <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle tabular-nums">
                <span className={m1Paid ? "text-positive" : ""}>
                  M1 20%: {m1Paid ? "1.00 released" : "1.00 locked"}
                </span>
                <span
                  className={
                    m2Paid
                      ? "text-positive"
                      : isTamper
                        ? "text-negative"
                        : ""
                  }
                >
                  M2 80%: {m2Paid ? "4.00 released" : isTamper ? "4.00 protected" : "4.00 locked"}
                </span>
              </div>
            </div>

            {/* SHA-256 Caliper Verification Gate */}
            <div
              className="rounded-lg p-2.5 transition-colors duration-200"
              style={{
                backgroundColor: isTamper
                  ? "var(--matte-negative-bg)"
                  : isFix
                    ? "var(--matte-positive-bg)"
                    : isProve
                      ? "var(--matte-gilt-bg)"
                      : "var(--surface-raised)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                  {isTamper ? (
                    <HashDiffIcon className="h-3.5 w-3.5 text-negative" />
                  ) : isFix ? (
                    <HashMatchIcon className="h-3.5 w-3.5 text-positive" />
                  ) : (
                    <SealLockIcon className="h-3.5 w-3.5 text-brand-gilt" />
                  )}
                  <span>SHA-256 Caliper Gate</span>
                </span>
                <span
                  className={`font-mono text-[10px] font-semibold ${
                    isTamper
                      ? "text-negative"
                      : isFix
                        ? "text-positive"
                        : isProve
                          ? "text-brand-gilt"
                          : "text-ink-subtle"
                  }`}
                >
                  {isFund
                    ? "UNLOCKED"
                    : isProve
                      ? "LOCKED"
                      : isTamper
                        ? "422 MISMATCH"
                        : "VERIFIED M1===M2"}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[10px]">
                <span className="truncate text-ink-muted">
                  {isFund
                    ? "Waiting for M1 failing test..."
                    : "Lock: d5851758...420b124f"}
                </span>
                {isTamper && (
                  <span className="shrink-0 font-semibold text-negative">
                    ≠ b52ca137...
                  </span>
                )}
                {isFix && (
                  <span className="shrink-0 font-semibold text-positive">
                    === exact
                  </span>
                )}
              </div>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: Bug Prover (20%) + Bug Fixer (80%) */}
          <div className="flex flex-col justify-between gap-3">
            {/* Node 4: Bug Prover (20%) */}
            <motion.div
              animate={{
                scale: isProve && !reduced ? 1.02 : 1,
                borderColor: m1Paid ? "var(--positive)" : "var(--line)",
              }}
              transition={{ duration: 0.35, ease: EASE_SMOOTH }}
              className="flex flex-col justify-between rounded-xl border bg-surface p-3.5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: m1Paid
                        ? "var(--matte-positive-bg)"
                        : "var(--matte-gilt-bg)",
                      color: m1Paid
                        ? "var(--matte-positive-ink)"
                        : "var(--matte-gilt-ink)",
                    }}
                  >
                    <Bug className="h-4.5 w-4.5" strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">
                      Bug Prover · 20%
                    </p>
                    <p className="truncate font-mono text-[10.5px] text-ink-subtle">
                      GC2ZU...2G42
                    </p>
                  </div>
                </div>
                <span
                  style={
                    m1Paid
                      ? {
                          backgroundColor: "var(--matte-positive-bg)",
                          color: "var(--matte-positive-ink)",
                        }
                      : {
                          backgroundColor: "var(--matte-neutral-bg)",
                          color: "var(--matte-neutral-ink)",
                        }
                  }
                  className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                >
                  {m1Paid ? "M1 Paid" : "Pending"}
                </span>
              </div>

              <div className="mt-2.5 flex items-center justify-between rounded-lg bg-surface-raised px-2.5 py-1.5 font-mono text-[11px] tabular-nums">
                <span className="text-ink-muted">Received</span>
                <motion.span
                  key={`prover-amt-${m1Paid}`}
                  initial={reduced ? false : { scale: 0.9, opacity: 0.5 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`font-semibold ${
                    m1Paid ? "text-positive" : "text-ink-subtle"
                  }`}
                >
                  {m1Paid ? "+1.00 USDC" : "0.00 USDC"}
                </motion.span>
              </div>
            </motion.div>

            {/* Node 5: Bug Fixer (80%) */}
            <motion.div
              animate={{
                scale: isFix && !reduced ? 1.02 : 1,
                borderColor: isFix
                  ? "var(--route-violet)"
                  : isTamper
                    ? "var(--negative)"
                    : "var(--line)",
              }}
              transition={{ duration: 0.35, ease: EASE_SMOOTH }}
              className="flex flex-col justify-between rounded-xl border bg-surface p-3.5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: isTamper
                        ? "var(--matte-negative-bg)"
                        : "var(--matte-violet-bg)",
                      color: isTamper
                        ? "var(--matte-negative-ink)"
                        : "var(--matte-violet-ink)",
                    }}
                  >
                    {isTamper ? (
                      <ShieldAlert className="h-4.5 w-4.5" strokeWidth={1.8} />
                    ) : (
                      <Code2 className="h-4.5 w-4.5" strokeWidth={1.8} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">
                      Bug Fixer · 80%
                    </p>
                    <p className="truncate font-mono text-[10.5px] text-ink-subtle">
                      GBNS5...LGOG
                    </p>
                  </div>
                </div>
                <span
                  style={
                    isFix
                      ? {
                          backgroundColor: "var(--matte-violet-bg)",
                          color: "var(--matte-violet-ink)",
                        }
                      : isTamper
                        ? {
                            backgroundColor: "var(--matte-negative-bg)",
                            color: "var(--matte-negative-ink)",
                          }
                        : {
                            backgroundColor: "var(--matte-neutral-bg)",
                            color: "var(--matte-neutral-ink)",
                          }
                  }
                  className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                >
                  {isFix ? "M2 Paid" : isTamper ? "Blocked 422" : "Pending"}
                </span>
              </div>

              <div className="mt-2.5 flex items-center justify-between rounded-lg bg-surface-raised px-2.5 py-1.5 font-mono text-[11px] tabular-nums">
                <span className="text-ink-muted">Received</span>
                <motion.span
                  key={`fixer-amt-${m2Paid}-${isTamper}`}
                  initial={reduced ? false : { scale: 0.9, opacity: 0.5 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`font-semibold ${
                    isFix
                      ? "text-route-violet"
                      : isTamper
                        ? "text-negative"
                        : "text-ink-subtle"
                  }`}
                >
                  {isFix ? "+4.00 USDC" : isTamper ? "0.00 (422)" : "0.00 USDC"}
                </motion.span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* BOTTOM LAYER (Option B): Live Animated Code / PR / Terminal Diff Strip */}
      <div className="mt-3.5 overflow-hidden rounded-xl border border-line bg-surface">
        <AnimatePresence mode="wait">
          <motion.div
            key={`diff-${stageId}`}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: EASE_SMOOTH }}
            className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4"
          >
            {isFund && (
              <>
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    style={{
                      backgroundColor: "var(--matte-gilt-bg)",
                      color: "var(--matte-gilt-ink)",
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                  >
                    <Terminal className="h-3 w-3" />
                    <span>ESCROW DEPLOY</span>
                  </span>
                  <code className="truncate font-mono text-xs text-ink">
                    deployMultiRelease(&#123; total: 5.00 USDC, split: [20%, 80%] &#125;)
                  </code>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                  Contract CDFQIEZ...MFEQ3
                </span>
              </>
            )}

            {isProve && (
              <>
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span
                    style={{
                      backgroundColor: "var(--matte-gilt-bg)",
                      color: "var(--matte-gilt-ink)",
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                  >
                    <GitPullRequest className="h-3 w-3" />
                    <span>PR #1 · stage:prove-bug</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-muted">
                    <FileCode2 className="h-3.5 w-3.5" />
                    <span>tests/pricing.repro.test.ts</span>
                  </span>
                  <code className="truncate font-mono text-xs text-ink">
                    assert.equal(calculateTotal(100, 150), 0)
                  </code>
                </div>
                <span
                  style={{
                    backgroundColor: "var(--matte-positive-bg)",
                    color: "var(--matte-positive-ink)",
                  }}
                  className="w-fit shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                >
                  FAIL (-50 !== 0) → Lock SHA-256
                </span>
              </>
            )}

            {isTamper && (
              <>
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span
                    style={{
                      backgroundColor: "var(--matte-negative-bg)",
                      color: "var(--matte-negative-ink)",
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                  >
                    <GitPullRequest className="h-3 w-3" />
                    <span>PR #2 · Edited Test</span>
                  </span>
                  <code className="truncate font-mono text-xs text-negative">
                    - calculateTotal(100, 150), 0 &nbsp; + calculateTotal(100, 150), -50
                  </code>
                </div>
                <span
                  style={{
                    backgroundColor: "var(--matte-negative-bg)",
                    color: "var(--matte-negative-ink)",
                  }}
                  className="w-fit shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                >
                  422 TEST_HASH_MISMATCH
                </span>
              </>
            )}

            {isFix && (
              <>
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span
                    style={{
                      backgroundColor: "var(--matte-violet-bg)",
                      color: "var(--matte-violet-ink)",
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                  >
                    <GitPullRequest className="h-3 w-3" />
                    <span>PR #3 · stage:fix-bug</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-muted">
                    <FileCode2 className="h-3.5 w-3.5" />
                    <span>src/pricing.ts</span>
                  </span>
                  <code className="truncate font-mono text-xs text-positive">
                    + const clamped = Math.min(discountPct, 100);
                  </code>
                </div>
                <span
                  style={{
                    backgroundColor: "var(--matte-positive-bg)",
                    color: "var(--matte-positive-ink)",
                  }}
                  className="w-fit shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                >
                  PASS + Same SHA-256 → +4.00 USDC
                </span>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
