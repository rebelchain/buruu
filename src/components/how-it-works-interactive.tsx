"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  HashDiffIcon,
  HashMatchIcon,
  PipelineConnectorSvg,
  SealLockIcon,
  StatusRing,
} from "@/components/icons";

type StepId = "fund" | "prove" | "fix" | "tamper";

interface StepConfig {
  id: StepId;
  index: string;
  label: string;
  shortTag: string;
  headline: string;
  summary: string;
  escrowStatus: string;
  m1Released: boolean;
  m2Released: boolean;
  hashLocked: boolean;
  isTamper: boolean;
  releasedPct: number;
  releasedUsdc: string;
  remainingUsdc: string;
  ciCommand: string;
  verdictCode: string;
  verdictText: string;
}

const STEPS: StepConfig[] = [
  {
    id: "fund",
    index: "01",
    label: "Fund Escrow",
    shortTag: "100 USDC locked",
    headline: "Maintainer locks 100.00 Testnet USDC without a browser wallet.",
    summary:
      "Sign in with GitHub via Cavos, deploy one Trustless Work V1 Multi-Release Escrow (20% Prover / 80% Fixer), and fund it on Stellar Testnet.",
    escrowStatus: "FUNDED · Awaiting M1",
    m1Released: false,
    m2Released: false,
    hashLocked: false,
    isTamper: false,
    releasedPct: 0,
    releasedUsdc: "0.00",
    remainingUsdc: "100.00",
    ciCommand: "wallet.signXdr(deploy + fund 100.00 USDC)",
    verdictCode: "200",
    verdictText: "Escrow live on Stellar Testnet. CI Attestor assigned as releaseSigner.",
  },
  {
    id: "prove",
    index: "02",
    label: "Prove Bug (20%)",
    shortTag: "CI FAIL -> Lock",
    headline: "Bug Prover submits a failing test and locks its SHA-256 digest.",
    summary:
      "GitHub Actions runs the reproduction test, confirms FAIL, hashes the file (SHA-256), and sends an HMAC-signed webhook. Buruu locks the hash and releases 20.00 USDC.",
    escrowStatus: "M1_PAID · Hash Locked",
    m1Released: true,
    m2Released: false,
    hashLocked: true,
    isTamper: false,
    releasedPct: 20,
    releasedUsdc: "20.00",
    remainingUsdc: "80.00",
    ciCommand: "PROVE_BUG · tests/pricing.repro.test.ts -> FAIL",
    verdictCode: "200",
    verdictText: "SHA-256 locked (a84f3d9c...3456789a). Milestone 1 (20.00 USDC) released.",
  },
  {
    id: "fix",
    index: "03",
    label: "Verify Fix (80%)",
    shortTag: "CI PASS -> Pay",
    headline: "Bug Fixer ships code that makes the exact locked test pass.",
    summary:
      "GitHub Actions re-hashes the identical test file, verifies PASS, and signs the webhook. Because SHA-256 matches byte-for-byte, Buruu releases 80.00 USDC automatically.",
    escrowStatus: "COMPLETED · 100% Settled",
    m1Released: true,
    m2Released: true,
    hashLocked: true,
    isTamper: false,
    releasedPct: 100,
    releasedUsdc: "100.00",
    remainingUsdc: "0.00",
    ciCommand: "FIX_BUG · sha256(M2) === sha256(M1) -> PASS",
    verdictCode: "200",
    verdictText: "Byte-for-byte SHA-256 match verified. Milestone 2 (80.00 USDC) released.",
  },
  {
    id: "tamper",
    index: "422",
    label: "Tamper Guard",
    shortTag: "Edited test blocked",
    headline: "Editing a single byte of the locked test blocks payout immediately.",
    summary:
      "If a contributor weakens or deletes assertions so CI reports PASS, the computed SHA-256 diverges from Milestone 1. Buruu rejects the webhook with 422 TEST_HASH_MISMATCH.",
    escrowStatus: "M1_PAID · Payout Blocked",
    m1Released: true,
    m2Released: false,
    hashLocked: true,
    isTamper: true,
    releasedPct: 20,
    releasedUsdc: "20.00",
    remainingUsdc: "80.00",
    ciCommand: "FIX_BUG · sha256(9f10c44e...) !== locked(a84f3d9c...)",
    verdictCode: "422",
    verdictText: "TEST_HASH_MISMATCH: Submitted test hash differs from locked M1 digest. 80.00 USDC stays locked.",
  },
];

export function HowItWorksInteractive() {
  const [activeId, setActiveId] = useState<StepId>("prove");
  const activeIndex = STEPS.findIndex((s) => s.id === activeId);
  const step = STEPS[activeIndex] ?? STEPS[0];

  function handleNext() {
    const nextIdx = (activeIndex + 1) % STEPS.length;
    setActiveId(STEPS[nextIdx].id);
  }

  const m1Flex = step.m1Released ? 20 : 0;
  const m2Flex = step.m2Released ? 80 : 0;
  const lockedFlex = 100 - m1Flex - m2Flex;

  return (
    <section id="how-it-works" aria-labelledby="how-it-works-heading" className="scroll-mt-20">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2
            id="how-it-works-heading"
            className="text-[1.25rem] font-normal tracking-[-0.02em] text-ink sm:text-[1.35rem]"
          >
            How deterministic settlement works
          </h2>
          <p className="text-sm text-ink-muted">
            Step through the live escrow state machine or trigger the SHA-256 anti-tamper check.
          </p>
        </div>

        <button
          type="button"
          onClick={handleNext}
          className="instrument-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-ink sm:min-h-[36px]"
        >
          <span>Next stage</span>
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>

      <div className="surface-card rounded-[16px] p-4 sm:p-6">
        {/* Interactive Step Selector Bar */}
        <div
          role="tablist"
          aria-label="Settlement lifecycle steps"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {STEPS.map((item) => {
            const isActive = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(item.id)}
                className={`flex min-h-[44px] flex-col items-start justify-center rounded-xl border px-3 py-2.5 text-left transition-[background-color,border-color,box-shadow] duration-200 ${
                  isActive
                    ? item.isTamper
                      ? "border-negative/50 bg-surface-elevated shadow-sm"
                      : "gilt-highlight"
                    : "border-line-subtle bg-surface-elevated/50 hover:bg-surface-hover/70"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[11px] font-medium tabular-nums ${
                      item.isTamper
                        ? "text-negative"
                        : isActive
                          ? "text-brand-gilt"
                          : "text-ink-subtle"
                    }`}
                  >
                    {item.index}
                  </span>
                  <StatusRing
                    tone={
                      isActive
                        ? item.isTamper
                          ? "negative"
                          : item.id === "fix"
                            ? "positive"
                            : "gilt"
                        : "neutral"
                    }
                    className="h-2.5 w-2.5"
                  />
                </div>
                <span className="mt-0.5 text-xs font-medium text-ink">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Animated State Machine Stage */}
        <div className="mt-5 grid grid-cols-1 gap-5 border-t border-line pt-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center">
          {/* Left: Live 3-Node Visual Flow */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 items-stretch gap-2.5 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.1fr)_auto_minmax(0,1fr)] sm:gap-1.5">
              {/* Node 1: M1 Prover */}
              <div
                className={`rounded-xl border p-3.5 transition-all duration-300 ${
                  step.m1Released
                    ? "border-positive/40 bg-surface shadow-sm"
                    : step.id === "fund"
                      ? "border-brand-gilt/50 bg-surface"
                      : "border-line bg-surface-elevated/50"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.04em] text-brand-gilt">
                    M1 · 20%
                  </span>
                  <StatusRing tone={step.m1Released ? "positive" : "gilt"} className="h-2.5 w-2.5" />
                </div>
                <p className="mt-1.5 text-xs font-medium text-ink">Bug Prover</p>
                <p className="mt-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
                  {step.m1Released ? "20.00 USDC paid" : "20.00 USDC locked"}
                </p>
              </div>

              <PipelineConnectorSvg />

              {/* Center Node: SHA-256 Lock Gate */}
              <div
                className={`rounded-xl border p-3.5 transition-all duration-300 ${
                  step.isTamper
                    ? "border-negative/55 bg-surface shadow-sm"
                    : step.hashLocked
                      ? "gilt-highlight"
                      : "border-line bg-surface-elevated/50"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.04em] ${
                      step.isTamper ? "text-negative" : "text-brand-gilt"
                    }`}
                  >
                    {step.isTamper ? (
                      <HashDiffIcon className="h-3 w-3" />
                    ) : (
                      <SealLockIcon className="h-3 w-3" />
                    )}
                    <span>SHA-256 Gate</span>
                  </span>
                </div>
                <p className="mt-1.5 font-mono text-[11px] font-medium text-ink tabular-nums">
                  {step.isTamper
                    ? "MISMATCH (422)"
                    : step.hashLocked
                      ? "a84f3d9c...789a"
                      : "Awaiting M1 PR"}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  {step.isTamper
                    ? "Hash diverged"
                    : step.m2Released
                      ? "M1 === M2 verified"
                      : step.hashLocked
                        ? "Digest locked"
                        : "Unlocked"}
                </p>
              </div>

              <PipelineConnectorSvg />

              {/* Node 2: M2 Fixer */}
              <div
                className={`rounded-xl border p-3.5 transition-all duration-300 ${
                  step.m2Released
                    ? "border-positive/40 bg-surface shadow-sm"
                    : step.isTamper
                      ? "border-negative/40 bg-surface-elevated/50"
                      : "border-line bg-surface-elevated/50"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.04em] text-route-violet">
                    M2 · 80%
                  </span>
                  <StatusRing
                    tone={
                      step.m2Released
                        ? "positive"
                        : step.isTamper
                          ? "negative"
                          : "neutral"
                    }
                    className="h-2.5 w-2.5"
                  />
                </div>
                <p className="mt-1.5 text-xs font-medium text-ink">Bug Fixer</p>
                <p className="mt-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
                  {step.m2Released
                    ? "80.00 USDC paid"
                    : step.isTamper
                      ? "Release blocked"
                      : "80.00 USDC locked"}
                </p>
              </div>
            </div>

            {/* Animated Escrow Release Progress Bar */}
            <div className="space-y-2 rounded-xl border border-line-subtle bg-surface-elevated/60 p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                <span className="font-medium text-ink">{step.escrowStatus}</span>
                <span className="font-mono text-ink-muted">
                  Released: <strong className="text-ink">{step.releasedUsdc}</strong> / 100.00 USDC
                </span>
              </div>
              <div
                className="flex h-2 w-full overflow-hidden rounded-full bg-line"
                role="img"
                aria-label={`Escrow settlement progress: ${step.releasedPct}% released`}
              >
                <div
                  className="split-segment h-full bg-brand-gilt"
                  style={{ flexGrow: m1Flex }}
                />
                <div
                  className="split-segment h-full bg-route-violet"
                  style={{ flexGrow: m2Flex }}
                />
                <div
                  className="split-segment h-full bg-transparent"
                  style={{ flexGrow: lockedFlex }}
                />
              </div>
            </div>
          </div>

          {/* Right: Crisp Explanation + Deterministic Verdict Strip */}
          <div className="space-y-3 lg:border-l lg:border-line lg:pl-6">
            <div className="space-y-1.5">
              <h3 className="text-[1.02rem] font-medium leading-snug tracking-[-0.01em] text-ink">
                {step.headline}
              </h3>
              <p className="text-[0.875rem] leading-[1.6] text-ink-muted">
                {step.summary}
              </p>
            </div>

            <div className="rounded-lg border border-line bg-surface-elevated px-3 py-2 font-mono text-[11px] text-ink-muted">
              <span className="text-ink-subtle">$ </span>
              <span className="text-ink">{step.ciCommand}</span>
            </div>

            <div
              className={`verdict-strip flex items-start gap-2.5 rounded-lg border-l-[3px] p-3 text-xs ${
                step.isTamper ? "border-l-negative" : "border-l-positive"
              }`}
            >
              {step.isTamper ? (
                <HashDiffIcon className="mt-0.5 h-4 w-4 shrink-0 text-negative" />
              ) : (
                <HashMatchIcon className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
              )}
              <div className="min-w-0 space-y-0.5">
                <span className="font-mono text-[11px] font-medium text-ink">
                  HTTP {step.verdictCode}
                </span>
                <p className="leading-relaxed text-ink-muted">{step.verdictText}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
