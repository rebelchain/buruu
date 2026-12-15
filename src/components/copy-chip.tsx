"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { truncateMiddle } from "@/lib/format";

export { truncateMiddle };

interface CopyChipProps {
  value: string;
  label?: string;
  head?: number;
  tail?: number;
  explorerUrl?: string;
  isSimulated?: boolean;
  fullWidth?: boolean;
  variant?: "inline" | "box";
}

export function CopyChip({
  value,
  label,
  head = 6,
  tail = 6,
  explorerUrl,
  isSimulated = false,
  fullWidth = false,
  variant = "inline",
}: CopyChipProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in non-secure contexts
    }
  }

  const containerClass =
    variant === "box"
      ? `inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-raised px-2.5 py-1 text-xs ${
          fullWidth ? "w-full justify-between" : ""
        }`
      : `inline-flex items-center gap-2 py-0.5 text-xs ${
          fullWidth ? "w-full justify-between" : ""
        }`;

  return (
    <div className={containerClass}>
      <div className="flex min-w-0 items-center gap-2">
        {label && (
          <span className="shrink-0 text-[11px] text-ink-subtle">{label}</span>
        )}
        <code
          className="truncate font-mono text-xs text-ink tabular-nums"
          title={value}
        >
          {truncateMiddle(value, head, tail)}
        </code>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${label ?? "value"}`}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded px-1.5 text-ink-subtle transition-[background-color] duration-150 hover:bg-surface-hover hover:text-ink sm:h-6 sm:min-h-0 sm:min-w-0 sm:px-1"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-positive" strokeWidth={1.75} />
              <span className="text-[11px] font-medium text-positive">Copied</span>
            </>
          ) : (
            <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
          )}
        </button>

        {explorerUrl && !isSimulated && (
          <a
            href={explorerUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open on Stellar Expert Testnet"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded text-ink-subtle transition-[background-color] duration-150 hover:bg-surface-hover hover:text-ink sm:h-6 sm:w-6 sm:min-h-0 sm:min-w-0"
          >
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
          </a>
        )}
      </div>
    </div>
  );
}
