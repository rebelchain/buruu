"use client";

import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HowItWorksStage, type StageId } from "@/components/how-it-works-stage";
import { HashDiffIcon, HashMatchIcon, SealLockIcon, StatusRing } from "@/components/icons";

const AUTO_PLAY_MS = 4500;

interface StageMeta {
  id: StageId;
  index: string;
  label: string;
  caption: string;
  code: string;
  tone: "gilt" | "positive" | "negative" | "violet";
}

const STAGES: StageMeta[] = [
  {
    id: "fund",
    index: "01",
    label: "Fund Escrow",
    caption: "Maintainer locks 5.00 Testnet USDC via Cavos seedless signing into one Trustless Work V1 escrow.",
    code: "HTTP 200 · ESCROW_FUNDED",
    tone: "gilt",
  },
  {
    id: "prove",
    index: "02",
    label: "Prove Bug (20%)",
    caption: "Failing reproduction test PR #1 locks its SHA-256 digest and releases 1.00 USDC to the Bug Prover.",
    code: "HTTP 200 · M1_RELEASED",
    tone: "gilt",
  },
  {
    id: "tamper",
    index: "03",
    label: "Tamper Guard (422)",
    caption: "Edited test PR #2 diverges from locked SHA-256; payout is blocked while 4.00 USDC stays protected.",
    code: "HTTP 422 · TEST_HASH_MISMATCH",
    tone: "negative",
  },
  {
    id: "fix",
    index: "04",
    label: "Verify Fix (80%)",
    caption: "Unmodified test PR #3 passes with M1 === M2; 4.00 USDC settles automatically to the Bug Fixer.",
    code: "HTTP 200 · M2_RELEASED",
    tone: "violet",
  },
];

const RING_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export function HowItWorksInteractive() {
  const reduced = useReducedMotion() ?? false;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [cycle, setCycle] = useState(0);

  const effectivePlaying = isPlaying && !reduced;
  const stage = STAGES[activeIndex] ?? STAGES[0];

  useEffect(() => {
    if (!effectivePlaying) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % STAGES.length);
      setCycle((c) => c + 1);
    }, AUTO_PLAY_MS);
    return () => clearInterval(timer);
  }, [effectivePlaying]);

  function handleSelectStage(idx: number) {
    setIsPlaying(false);
    setActiveIndex(idx);
    setCycle((c) => c + 1);
  }

  function handleTogglePlay() {
    setIsPlaying((prev) => !prev);
  }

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
            Live state-machine playback of escrow funding, SHA-256 locking, tamper rejection, and dual payouts.
          </p>
        </div>

        <button
          type="button"
          data-testid="how-it-works-play-toggle"
          onClick={handleTogglePlay}
          aria-pressed={effectivePlaying}
          aria-label={effectivePlaying ? "Pause settlement animation" : "Play settlement animation"}
          className="instrument-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full px-3.5 text-xs font-medium text-ink"
        >
          {effectivePlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 text-brand-gilt" strokeWidth={1.75} />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 text-brand-gilt" strokeWidth={1.75} />
              <span>Play</span>
            </>
          )}
        </button>
      </div>

      <div className="surface-card space-y-4 rounded-[16px] p-4 sm:p-6">
        {/* 4-Stage Tab Bar with Spring layoutId Sliding Gilt Selection Ring */}
        <div
          role="tablist"
          aria-label="Settlement lifecycle stages"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {STAGES.map((item, idx) => {
            const isActive = idx === activeIndex;
            const isTamperTab = item.id === "tamper";

            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectStage(idx)}
                className="relative flex min-h-[52px] flex-col items-start justify-center overflow-hidden rounded-xl border border-line-subtle bg-surface-elevated/50 px-3 py-2 text-left transition-colors hover:bg-surface-hover/70"
              >
                {isActive && (
                  <motion.div
                    layoutId="how-it-works-active-ring"
                    transition={reduced ? { duration: 0.01 } : RING_SPRING}
                    className={`pointer-events-none absolute inset-0 rounded-xl border ${
                      isTamperTab
                        ? "border-negative/60 bg-surface"
                        : "border-brand-gilt bg-brand-gilt-tint"
                    }`}
                    style={{
                      boxShadow: isTamperTab
                        ? "none"
                        : "0 0 20px var(--brand-gilt-tint)",
                    }}
                  />
                )}

                <div className="relative z-10 flex w-full items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[11px] font-medium tabular-nums ${
                      isTamperTab
                        ? "text-negative"
                        : isActive
                          ? "text-brand-gilt"
                          : "text-ink-subtle"
                    }`}
                  >
                    {item.index}
                  </span>
                  <StatusRing
                    tone={isActive ? item.tone : "neutral"}
                    className="h-2.5 w-2.5"
                  />
                </div>
                <span className="relative z-10 mt-0.5 text-xs font-medium text-ink">
                  {item.label}
                </span>

                {/* Thin Auto-Play Progress Bar on Active Tab */}
                {isActive && effectivePlaying && (
                  <motion.div
                    key={`progress-${item.id}-${cycle}`}
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-0 left-0 right-0 z-10 h-[2px] origin-left ${
                      isTamperTab ? "bg-negative" : "bg-brand-gilt"
                    }`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: AUTO_PLAY_MS / 1000, ease: "linear" }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Visual-First Animated SVG Motion Graphic Stage */}
        <HowItWorksStage stageId={stage.id} cycle={cycle} />

        {/* Compact Single-Line Visual Caption & Telemetry Strip */}
        <AnimatePresence mode="wait">
          <motion.div
            key={stage.id}
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
            transition={reduced ? { duration: 0.01 } : { duration: 0.18 }}
            className={`verdict-strip flex flex-col justify-between gap-2 rounded-lg border-l-[3px] px-3.5 py-2.5 text-xs sm:flex-row sm:items-center ${
              stage.id === "tamper"
                ? "border-l-negative"
                : stage.id === "fix"
                  ? "border-l-positive"
                  : "border-l-brand-gilt"
            }`}
          >
            <div className="flex min-w-0 items-center gap-2">
              {stage.id === "tamper" ? (
                <HashDiffIcon className="h-4 w-4 shrink-0 text-negative" />
              ) : stage.id === "fix" ? (
                <HashMatchIcon className="h-4 w-4 shrink-0 text-positive" />
              ) : (
                <SealLockIcon className="h-3.5 w-3.5 shrink-0 text-brand-gilt" />
              )}
              <p className="text-ink">{stage.caption}</p>
            </div>
            <span
              className={`shrink-0 font-mono text-[11px] font-medium tabular-nums ${
                stage.id === "tamper"
                  ? "text-negative"
                  : stage.id === "fix"
                    ? "text-positive"
                    : "text-brand-gilt"
              }`}
            >
              {stage.code}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
