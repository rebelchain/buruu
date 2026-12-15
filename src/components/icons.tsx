import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

/**
 * Official Buruu brand mark — Caliper Gate (precision registration brackets framing a two-facet checksum gate).
 */
export function BuruuLogo({ className = "h-6 w-6", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      {...props}
    >
      <path
        d="M5 11V6.5C5 5.67 5.67 5 6.5 5H11M21 5H25.5C26.33 5 27 5.67 27 6.5V11M27 21V25.5C27 26.33 26.33 27 25.5 27H21M11 27H6.5C5.67 27 5 26.33 5 25.5V21"
        stroke="var(--ink)"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <path d="M16 9L23 16L16 23L9 16L16 9Z" fill="var(--brand-gilt)" />
      <path d="M16 9L23 16L16 23V9Z" fill="var(--ink)" fillOpacity={0.82} />
    </svg>
  );
}

/**
 * Precision concentric status dot (replaces generic CheckCircle2 / ShieldCheck pills).
 */
export function StatusRing({
  tone = "neutral",
  className = "",
}: {
  tone?: "positive" | "negative" | "gilt" | "violet" | "neutral";
  className?: string;
}) {
  const coreTone =
    tone === "positive"
      ? "bg-positive"
      : tone === "negative"
        ? "bg-negative"
        : tone === "gilt"
          ? "bg-brand-gilt"
          : tone === "violet"
            ? "bg-route-violet"
            : "bg-ink-subtle";

  const haloTone =
    tone === "positive"
      ? "border-positive/35"
      : tone === "negative"
        ? "border-negative/35"
        : tone === "gilt"
          ? "border-brand-gilt/40"
          : tone === "violet"
            ? "border-route-violet/40"
            : "border-line";

  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-full border ${haloTone} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${coreTone}`} />
    </span>
  );
}

/**
 * Geometric checksum lock seal for SHA-256 lock gate & pinned proof telemetry.
 */
export function SealLockIcon({ className = "h-3.5 w-3.5", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M5 7V5a3 3 0 0 1 6 0v2" />
      <rect x="2.75" y="7" width="10.5" height="6.75" rx="1.5" />
      <path d="M8 9.5v2" />
    </svg>
  );
}

/**
 * Diverging checksum diff icon (replaces generic ShieldAlert / XCircle for 422 tamper state).
 */
export function HashDiffIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M2.5 4.75h4.25M9.25 4.75h4.25" />
      <path d="M2.5 8h3M10.5 8h3" />
      <path d="M2.5 11.25h4.25M9.25 11.25h4.25" />
      <path d="M10.25 2.5L5.75 13.5" />
    </svg>
  );
}

/**
 * Caliper checksum match icon (replaces generic ShieldCheck / CheckCircle2 for 200 verified state).
 */
export function HashMatchIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M4.5 2.75H3a1 1 0 0 0-1 1v8.5a1 1 0 0 0 1 1h1.5" />
      <path d="M11.5 2.75H13a1 1 0 0 1 1 1v8.5a1 1 0 0 1-1 1h-1.5" />
      <path d="M5.5 8.25l1.75 1.75 3.5-4" />
    </svg>
  );
}

/**
 * Subtle dashed SVG directional connector between M1 -> SHA-256 Gate -> M2.
 */
export function PipelineConnectorSvg() {
  return (
    <div
      className="flex items-center justify-center py-0.5 text-route-violet md:py-0"
      aria-hidden="true"
    >
      {/* Mobile vertical dashed connector */}
      <svg
        viewBox="0 0 16 24"
        fill="none"
        className="h-6 w-4 md:hidden"
      >
        <path
          d="M8 1v18"
          stroke="currentColor"
          strokeWidth={1.4}
          className="pipeline-dash"
        />
        <path
          d="M4.75 16.25L8 19.75l3.25-3.5"
          stroke="currentColor"
          strokeWidth={1.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Desktop horizontal dashed connector */}
      <svg
        viewBox="0 0 20 16"
        fill="none"
        className="hidden h-4 w-5 md:block"
      >
        <path
          d="M1 8h14"
          stroke="currentColor"
          strokeWidth={1.4}
          className="pipeline-dash"
        />
        <path
          d="M12.25 4.75L15.75 8l-3.5 3.25"
          stroke="currentColor"
          strokeWidth={1.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
