"use client";

import { formatUsdc } from "@/lib/format";

interface SplitBarProps {
  totalUsdc: number;
  proverPct: number;
  fixerPct: number;
}

export function SplitBar({ totalUsdc, proverPct, fixerPct }: SplitBarProps) {
  const proverUsdc = (totalUsdc * proverPct) / 100;
  const fixerUsdc = (totalUsdc * fixerPct) / 100;
  const proverFormatted = formatUsdc(proverUsdc);
  const fixerFormatted = formatUsdc(fixerUsdc);

  return (
    <div className="space-y-2">
      <div
        className="flex h-2 w-full overflow-hidden rounded-full bg-surface-raised"
        role="img"
        aria-label={`Escrow split: ${proverPct}% Bug Prover, ${fixerPct}% Bug Fixer`}
      >
        <div
          className="split-segment h-full bg-brand-gilt"
          style={{ flexGrow: proverPct }}
        />
        <div className="w-[2px] shrink-0 bg-surface" />
        <div
          className="split-segment h-full bg-route-violet"
          style={{ flexGrow: fixerPct }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="h-2 w-2 shrink-0 rounded-full bg-brand-gilt" aria-hidden="true" />
          <span className="text-ink-muted">M1 Prover ({proverPct}%)</span>
          <span
            className="font-medium text-ink"
            title={proverFormatted.isCompact ? proverFormatted.full : undefined}
          >
            {proverFormatted.display} USDC
          </span>
        </div>
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="h-2 w-2 shrink-0 rounded-full bg-route-violet" aria-hidden="true" />
          <span className="text-ink-muted">M2 Fixer ({fixerPct}%)</span>
          <span
            className="font-medium text-ink"
            title={fixerFormatted.isCompact ? fixerFormatted.full : undefined}
          >
            {fixerFormatted.display} USDC
          </span>
        </div>
      </div>
    </div>
  );
}
