"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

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

  // Vault bar inner width (max 192px)
  const m1BarWidth = m1Paid ? 38.4 : 0;
  const m2BarWidth = m2Paid ? 153.6 : 0;
  const vaultFillWidth = isFund ? 192 : isProve || isTamper ? 153.6 : 0;

  const ciSubLabel = isFund
    ? "Workflow armed"
    : isProve
      ? "PR #4 · FAIL"
      : isTamper
        ? "PR #5 · Edited PASS"
        : "PR #6 · Valid PASS";

  return (
    <div
      data-testid="how-it-works-stage"
      className="relative overflow-hidden rounded-xl border border-line-subtle bg-surface-elevated/65 p-2 sm:p-4"
    >
      <svg
        viewBox="0 0 840 280"
        className="block h-auto w-full select-none"
        role="img"
        aria-label={`Animated deterministic settlement diagram: stage ${stageId}`}
      >
        <defs>
          <linearGradient id="buruu-scan-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand-gilt)" stopOpacity="0" />
            <stop offset="50%" stopColor="var(--brand-gilt)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--brand-gilt)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Subtle structural rails */}
        {/* Path 1: Maintainer -> Vault */}
        <path
          d="M 196 61 C 248 61, 256 105, 300 105"
          fill="none"
          stroke={isFund ? "var(--brand-gilt)" : "var(--line)"}
          strokeWidth={isFund ? 1.75 : 1.25}
          strokeDasharray="4 4"
          className={isFund && !reduced ? "pipeline-dash" : ""}
        />
        {/* Path 2: GitHub Actions -> SHA-256 Gate */}
        <path
          d="M 196 219 C 248 219, 256 184, 300 184"
          fill="none"
          stroke={
            isTamper
              ? "var(--negative)"
              : isProve || isFix
                ? "var(--brand-gilt)"
                : "var(--line)"
          }
          strokeWidth={isProve || isTamper || isFix ? 1.75 : 1.25}
          strokeDasharray="4 4"
          className={(isProve || isFix) && !reduced ? "pipeline-dash" : ""}
        />
        {/* Path 3: Vault -> Bug Prover (20%) */}
        <path
          d="M 540 105 C 584 105, 592 61, 644 61"
          fill="none"
          stroke={m1Paid ? "var(--brand-gilt)" : "var(--line)"}
          strokeWidth={isProve ? 1.85 : 1.25}
          strokeDasharray="4 4"
          className={isProve && !reduced ? "pipeline-dash" : ""}
        />
        {/* Path 4: Vault -> Bug Fixer (80%) */}
        <path
          d="M 540 184 C 584 184, 592 219, 644 219"
          fill="none"
          stroke={
            isFix
              ? "var(--route-violet)"
              : isTamper
                ? "var(--negative)"
                : "var(--line)"
          }
          strokeWidth={isFix ? 1.85 : 1.25}
          strokeDasharray="4 4"
          className={isFix && !reduced ? "pipeline-dash" : ""}
        />

        {/* NODE 1 (Top-Left): Maintainer · Cavos */}
        <g>
          <rect
            x="24"
            y="26"
            width="172"
            height="70"
            rx="12"
            fill="var(--surface)"
            stroke={isFund ? "var(--brand-gilt)" : "var(--line)"}
            strokeWidth={isFund ? 1.5 : 1}
          />
          <circle
            cx="42"
            cy="46"
            r="4"
            fill={isFund ? "var(--brand-gilt)" : "var(--ink-subtle)"}
          />
          <text
            x="54"
            y="50"
            fill="var(--ink)"
            fontSize="12"
            fontWeight="500"
            fontFamily="var(--font-sans)"
          >
            Maintainer · Cavos
          </text>
          <text
            x="40"
            y="72"
            fill="var(--ink-muted)"
            fontSize="10.5"
            fontFamily="var(--font-mono)"
          >
            {isFund ? "signXdr(100 USDC)" : "Seedless G... wallet"}
          </text>
        </g>

        {/* NODE 2 (Bottom-Left): GitHub Actions CI */}
        <g>
          <rect
            x="24"
            y="184"
            width="172"
            height="70"
            rx="12"
            fill="var(--surface)"
            stroke={
              isTamper
                ? "var(--negative)"
                : isProve || isFix
                  ? "var(--brand-gilt)"
                  : "var(--line)"
            }
            strokeWidth={isProve || isTamper || isFix ? 1.5 : 1}
          />
          <circle
            cx="42"
            cy="204"
            r="4"
            fill={
              isTamper
                ? "var(--negative)"
                : isProve || isFix
                  ? "var(--brand-gilt)"
                  : "var(--ink-subtle)"
            }
          />
          <text
            x="54"
            y="208"
            fill="var(--ink)"
            fontSize="12"
            fontWeight="500"
            fontFamily="var(--font-sans)"
          >
            GitHub Actions CI
          </text>
          <text
            x="40"
            y="230"
            fill={isTamper ? "var(--negative)" : "var(--ink-muted)"}
            fontSize="10.5"
            fontFamily="var(--font-mono)"
          >
            {ciSubLabel}
          </text>
        </g>

        {/* CENTER HUB: Trustless Work V1 Vault & SHA-256 Gate */}
        <g>
          {/* Outer dashed architectural halo */}
          <rect
            x="293"
            y="21"
            width="254"
            height="238"
            rx="18"
            fill="none"
            stroke={
              isTamper
                ? "var(--negative)"
                : isFix
                  ? "var(--positive)"
                  : hashLocked || isFund
                    ? "var(--brand-gilt)"
                    : "var(--line)"
            }
            strokeOpacity={isFund || hashLocked ? 0.45 : 0.3}
            strokeWidth="1"
            strokeDasharray="3 4"
          />

          {/* Hub Surface */}
          <rect
            x="300"
            y="28"
            width="240"
            height="224"
            rx="14"
            fill="var(--surface)"
            stroke={
              isTamper
                ? "var(--negative)"
                : isFix
                  ? "var(--positive)"
                  : "var(--brand-gilt)"
            }
            strokeWidth="1.5"
          />

          {/* Top Section: Trustless Work Vault */}
          <text
            x="320"
            y="53"
            fill="var(--ink-subtle)"
            fontSize="10"
            fontWeight="500"
            letterSpacing="0.06em"
            fontFamily="var(--font-mono)"
          >
            TRUSTLESS WORK VAULT
          </text>
          <text
            x="520"
            y="53"
            textAnchor="end"
            fill={isFix ? "var(--positive)" : "var(--ink)"}
            fontSize="11"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            {isFund
              ? "100.00 USDC"
              : isProve || isTamper
                ? "80.00 LOCKED"
                : "100% SETTLED"}
          </text>

          {/* Vault Progress Track */}
          <rect
            x="320"
            y="66"
            width="192"
            height="10"
            rx="5"
            fill="var(--surface-elevated)"
            stroke="var(--line)"
            strokeWidth="0.75"
          />
          {/* Vault Remaining Locked Fill */}
          <motion.rect
            x={320 + m1BarWidth}
            y="66"
            height="10"
            rx="5"
            fill="var(--line)"
            initial={false}
            animate={{ width: vaultFillWidth }}
            transition={
              reduced
                ? { duration: 0.01 }
                : { duration: 0.52, ease: EASE_SMOOTH }
            }
          />
          {/* Released M1 Segment (Gilt 20%) */}
          <motion.rect
            x="320"
            y="66"
            height="10"
            rx="5"
            fill="var(--brand-gilt)"
            initial={false}
            animate={{ width: m1BarWidth }}
            transition={
              reduced
                ? { duration: 0.01 }
                : { duration: 0.52, ease: EASE_SMOOTH, delay: isProve ? 0.55 : 0 }
            }
          />
          {/* Released M2 Segment (Violet 80%) */}
          <motion.rect
            x={320 + m1BarWidth}
            y="66"
            height="10"
            rx="5"
            fill="var(--route-violet)"
            initial={false}
            animate={{ width: m2BarWidth }}
            transition={
              reduced
                ? { duration: 0.01 }
                : { duration: 0.52, ease: EASE_SMOOTH, delay: isFix ? 0.55 : 0 }
            }
          />

          <text
            x="320"
            y="95"
            fill="var(--ink-muted)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            M1 20% {m1Paid ? "PAID" : "LOCKED"}
          </text>
          <text
            x="512"
            y="95"
            textAnchor="end"
            fill={
              isFix
                ? "var(--positive)"
                : isTamper
                  ? "var(--negative)"
                  : "var(--ink-muted)"
            }
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            M2 80% {m2Paid ? "PAID" : isTamper ? "BLOCKED" : "LOCKED"}
          </text>

          {/* Hairline Divider inside Hub */}
          <line
            x1="316"
            y1="116"
            x2="524"
            y2="116"
            stroke="var(--line)"
            strokeWidth="1"
          />

          {/* Bottom Section: SHA-256 Lock Gate */}
          <text
            x="320"
            y="140"
            fill={isTamper ? "var(--negative)" : "var(--brand-gilt)"}
            fontSize="10.5"
            fontWeight="600"
            letterSpacing="0.05em"
            fontFamily="var(--font-mono)"
          >
            SHA-256 LOCK GATE
          </text>
          <text
            x="520"
            y="140"
            textAnchor="end"
            fill={
              isTamper
                ? "var(--negative)"
                : isFix
                  ? "var(--positive)"
                  : hashLocked
                    ? "var(--brand-gilt)"
                    : "var(--ink-subtle)"
            }
            fontSize="10"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            {isFund
              ? "UNLOCKED"
              : isProve
                ? "LOCKED"
                : isTamper
                  ? "422 BLOCKED"
                  : "M1 === M2"}
          </text>

          {/* Digest Well */}
          <rect
            x="320"
            y="154"
            width="200"
            height="78"
            rx="9"
            fill="var(--surface-elevated)"
            stroke={
              isTamper
                ? "var(--negative)"
                : isFix
                  ? "var(--positive)"
                  : hashLocked
                    ? "var(--brand-gilt)"
                    : "var(--line)"
            }
            strokeWidth={isTamper || isProve || isFix ? 1.25 : 0.75}
          />

          {/* Animated Scan Sweep on Prove / Fix */}
          <AnimatePresence>
            {(isProve || isFix) && !reduced && (
              <motion.rect
                key={`scan-${animKey}`}
                x="322"
                width="196"
                height="18"
                rx="4"
                fill="url(#buruu-scan-grad)"
                initial={{ y: 156, opacity: 0 }}
                animate={{ y: [156, 212, 156], opacity: [0, 1, 0] }}
                transition={{ duration: 1.1, delay: 0.35, ease: "easeInOut" }}
              />
            )}
          </AnimatePresence>

          {/* Crimson Shockwave on Tamper 422 */}
          <AnimatePresence>
            {isTamper && !reduced && (
              <motion.rect
                key={`shock-${animKey}`}
                x="320"
                y="154"
                width="200"
                height="78"
                rx="9"
                fill="none"
                stroke="var(--negative)"
                strokeWidth="2"
                initial={{ opacity: 0.85, scale: 1 }}
                animate={{ opacity: 0, scale: 1.07 }}
                transition={{ duration: 0.65, delay: 0.45, ease: "easeOut" }}
                style={{ transformOrigin: "420px 193px" }}
              />
            )}
          </AnimatePresence>

          {/* Digest Readout Inside Well */}
          <text
            x="332"
            y="177"
            fill="var(--ink-subtle)"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
          >
            {isTamper ? "LOCKED M1:" : "TEST FILE:"}
          </text>
          <text
            x="402"
            y="177"
            fill="var(--ink)"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
          >
            {isTamper ? "a84f3d9c...789a" : "pricing.repro.test.ts"}
          </text>

          <text
            x="332"
            y="198"
            fill="var(--ink-subtle)"
            fontSize="9.5"
            fontFamily="var(--font-mono)"
          >
            {isTamper ? "PR #5 HASH:" : "DIGEST:"}
          </text>
          <text
            x="402"
            y="198"
            fill={
              isTamper
                ? "var(--negative)"
                : isFix
                  ? "var(--positive)"
                  : hashLocked
                    ? "var(--brand-gilt)"
                    : "var(--ink-muted)"
            }
            fontSize="9.5"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            {isFund
              ? "awaiting M1..."
              : isTamper
                ? "9f10c44e...1c2d"
                : "a84f3d9c...789a"}
          </text>

          <text
            x="332"
            y="220"
            fill={
              isTamper
                ? "var(--negative)"
                : isFix || isProve
                  ? "var(--positive)"
                  : "var(--ink-subtle)"
            }
            fontSize="9.5"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            {isFund
              ? "STATUS: ARMED"
              : isProve
                ? "VERDICT: LOCKED -> PAY 20%"
                : isTamper
                  ? "9f10... ≠ a84f... · 422 REJECTED"
                  : "MATCH CONFIRMED -> PAY 80%"}
          </text>
        </g>

        {/* NODE 3 (Top-Right): Bug Prover (20%) */}
        <g>
          {/* 600ms Concentric Payout Ripple on Stage 2 */}
          <AnimatePresence>
            {isProve && !reduced && (
              <motion.rect
                key={`ripple-m1-${animKey}`}
                x="644"
                y="26"
                width="172"
                height="70"
                rx="12"
                fill="none"
                stroke="var(--positive)"
                strokeWidth="2"
                initial={{ opacity: 0, scale: 1 }}
                animate={{ opacity: [0, 0.7, 0], scale: [1, 1.09, 1.14] }}
                transition={{ duration: 0.65, delay: 1.05, ease: "easeOut" }}
                style={{ transformOrigin: "730px 61px" }}
              />
            )}
          </AnimatePresence>

          <rect
            x="644"
            y="26"
            width="172"
            height="70"
            rx="12"
            fill="var(--surface)"
            stroke={m1Paid ? "var(--positive)" : "var(--line)"}
            strokeWidth={isProve ? 1.6 : 1}
          />
          <circle
            cx="662"
            cy="46"
            r="4"
            fill={m1Paid ? "var(--positive)" : "var(--ink-subtle)"}
          />
          <text
            x="674"
            y="50"
            fill="var(--ink)"
            fontSize="12"
            fontWeight="500"
            fontFamily="var(--font-sans)"
          >
            Bug Prover (20%)
          </text>
          <text
            x="660"
            y="72"
            fill={m1Paid ? "var(--positive)" : "var(--ink-muted)"}
            fontSize="10.5"
            fontWeight={m1Paid ? "600" : "400"}
            fontFamily="var(--font-mono)"
          >
            {m1Paid ? "+20.00 USDC RELEASED" : "20.00 USDC pending"}
          </text>
        </g>

        {/* NODE 4 (Bottom-Right): Bug Fixer (80%) */}
        <g>
          {/* 600ms Concentric Payout Ripple on Stage 4 */}
          <AnimatePresence>
            {isFix && !reduced && (
              <motion.rect
                key={`ripple-m2-${animKey}`}
                x="644"
                y="184"
                width="172"
                height="70"
                rx="12"
                fill="none"
                stroke="var(--positive)"
                strokeWidth="2"
                initial={{ opacity: 0, scale: 1 }}
                animate={{ opacity: [0, 0.75, 0], scale: [1, 1.09, 1.14] }}
                transition={{ duration: 0.65, delay: 1.05, ease: "easeOut" }}
                style={{ transformOrigin: "730px 219px" }}
              />
            )}
          </AnimatePresence>

          <rect
            x="644"
            y="184"
            width="172"
            height="70"
            rx="12"
            fill="var(--surface)"
            stroke={
              m2Paid
                ? "var(--positive)"
                : isTamper
                  ? "var(--negative)"
                  : "var(--line)"
            }
            strokeWidth={isFix || isTamper ? 1.5 : 1}
          />
          <circle
            cx="662"
            cy="204"
            r="4"
            fill={
              m2Paid
                ? "var(--positive)"
                : isTamper
                  ? "var(--negative)"
                  : "var(--ink-subtle)"
            }
          />
          <text
            x="674"
            y="208"
            fill="var(--ink)"
            fontSize="12"
            fontWeight="500"
            fontFamily="var(--font-sans)"
          >
            Bug Fixer (80%)
          </text>
          <text
            x="660"
            y="230"
            fill={
              m2Paid
                ? "var(--positive)"
                : isTamper
                  ? "var(--negative)"
                  : "var(--ink-muted)"
            }
            fontSize="10.5"
            fontWeight={m2Paid || isTamper ? "600" : "400"}
            fontFamily="var(--font-mono)"
          >
            {m2Paid
              ? "+80.00 USDC RELEASED"
              : isTamper
                ? "80.00 USDC BLOCKED"
                : "80.00 USDC locked"}
          </text>
        </g>

        {/* ANIMATED FLYING PACKETS */}
        <AnimatePresence mode="wait">
          {/* Stage 01: 100 USDC packet Maintainer -> Vault */}
          {isFund && (
            <motion.g
              key={`pkt-fund-${animKey}`}
              initial={reduced ? { x: 248, y: 84, opacity: 1 } : { x: 190, y: 61, opacity: 0 }}
              animate={
                reduced
                  ? { x: 248, y: 84, opacity: 1 }
                  : { x: [190, 248, 294], y: [61, 82, 105], opacity: [0, 1, 1, 0] }
              }
              transition={
                reduced ? { duration: 0.01 } : { duration: 1.05, ease: EASE_SMOOTH }
              }
            >
              <rect
                x="-34"
                y="-11"
                width="68"
                height="22"
                rx="11"
                fill="var(--surface)"
                stroke="var(--brand-gilt)"
                strokeWidth="1.5"
              />
              <text
                x="0"
                y="3.5"
                textAnchor="middle"
                fill="var(--brand-gilt)"
                fontSize="9.5"
                fontWeight="600"
                fontFamily="var(--font-mono)"
              >
                100 USDC
              </text>
            </motion.g>
          )}

          {/* Stage 02: PR #4 FAIL -> Gate, then 20 USDC -> Bug Prover */}
          {isProve && (
            <g key={`pkt-prove-${animKey}`}>
              <motion.g
                initial={reduced ? { x: 248, y: 200, opacity: 1 } : { x: 192, y: 219, opacity: 0 }}
                animate={
                  reduced
                    ? { x: 248, y: 200, opacity: 1 }
                    : { x: [192, 248, 294], y: [219, 202, 184], opacity: [0, 1, 1, 0] }
                }
                transition={
                  reduced ? { duration: 0.01 } : { duration: 0.7, ease: EASE_SMOOTH }
                }
              >
                <rect
                  x="-36"
                  y="-11"
                  width="72"
                  height="22"
                  rx="11"
                  fill="var(--surface)"
                  stroke="var(--brand-gilt)"
                  strokeWidth="1.4"
                />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fill="var(--ink)"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  PR #4 FAIL
                </text>
              </motion.g>

              <motion.g
                initial={reduced ? { x: 592, y: 82, opacity: 1 } : { x: 544, y: 105, opacity: 0 }}
                animate={
                  reduced
                    ? { x: 592, y: 82, opacity: 1 }
                    : { x: [544, 592, 642], y: [105, 82, 61], opacity: [0, 1, 1, 0] }
                }
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 0.75, delay: 0.55, ease: EASE_SMOOTH }
                }
              >
                <rect
                  x="-32"
                  y="-11"
                  width="64"
                  height="22"
                  rx="11"
                  fill="var(--surface)"
                  stroke="var(--brand-gilt)"
                  strokeWidth="1.5"
                />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fill="var(--brand-gilt)"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  20 USDC
                </text>
              </motion.g>
            </g>
          )}

          {/* Stage 03: PR #5 Edited hits Gate & rebounds with 422 */}
          {isTamper && (
            <motion.g
              key={`pkt-tamper-${animKey}`}
              initial={reduced ? { x: 244, y: 204, opacity: 1 } : { x: 192, y: 219, opacity: 0 }}
              animate={
                reduced
                  ? { x: 244, y: 204, opacity: 1 }
                  : {
                      x: [192, 290, 232, 246],
                      y: [219, 184, 206, 202],
                      opacity: [0, 1, 1, 1],
                    }
              }
              transition={
                reduced
                  ? { duration: 0.01 }
                  : { duration: 0.95, times: [0, 0.45, 0.78, 1], ease: EASE_SMOOTH }
              }
            >
              <rect
                x="-40"
                y="-11"
                width="80"
                height="22"
                rx="11"
                fill="var(--surface)"
                stroke="var(--negative)"
                strokeWidth="1.5"
              />
              <text
                x="0"
                y="3.5"
                textAnchor="middle"
                fill="var(--negative)"
                fontSize="9.5"
                fontWeight="600"
                fontFamily="var(--font-mono)"
              >
                422 BLOCKED
              </text>
            </motion.g>
          )}

          {/* Stage 04: PR #6 Valid -> Gate, then 80 USDC Violet -> Bug Fixer */}
          {isFix && (
            <g key={`pkt-fix-${animKey}`}>
              <motion.g
                initial={reduced ? { x: 248, y: 200, opacity: 1 } : { x: 192, y: 219, opacity: 0 }}
                animate={
                  reduced
                    ? { x: 248, y: 200, opacity: 1 }
                    : { x: [192, 248, 294], y: [219, 202, 184], opacity: [0, 1, 1, 0] }
                }
                transition={
                  reduced ? { duration: 0.01 } : { duration: 0.65, ease: EASE_SMOOTH }
                }
              >
                <rect
                  x="-38"
                  y="-11"
                  width="76"
                  height="22"
                  rx="11"
                  fill="var(--surface)"
                  stroke="var(--positive)"
                  strokeWidth="1.4"
                />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fill="var(--positive)"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  PR #6 PASS
                </text>
              </motion.g>

              <motion.g
                initial={reduced ? { x: 592, y: 202, opacity: 1 } : { x: 544, y: 184, opacity: 0 }}
                animate={
                  reduced
                    ? { x: 592, y: 202, opacity: 1 }
                    : { x: [544, 592, 642], y: [184, 202, 219], opacity: [0, 1, 1, 0] }
                }
                transition={
                  reduced
                    ? { duration: 0.01 }
                    : { duration: 0.75, delay: 0.55, ease: EASE_SMOOTH }
                }
              >
                <rect
                  x="-32"
                  y="-11"
                  width="64"
                  height="22"
                  rx="11"
                  fill="var(--surface)"
                  stroke="var(--route-violet)"
                  strokeWidth="1.6"
                />
                <text
                  x="0"
                  y="3.5"
                  textAnchor="middle"
                  fill="var(--route-violet)"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  80 USDC
                </text>
              </motion.g>
            </g>
          )}
        </AnimatePresence>
      </svg>
    </div>
  );
}
