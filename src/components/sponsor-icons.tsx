import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

/**
 * Official Trustless Work hexagon TW mark.
 */
export function TrustlessWorkLogo({ className = "h-6 w-6" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logos/trustless-work.svg"
      alt="Trustless Work"
      width={24}
      height={24}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}

/**
 * Official Cavos 4-petal diamond star mark on Cavos brand square.
 */
export function CavosLogo({ className = "h-6 w-6" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logos/cavos.svg"
      alt="Cavos"
      width={24}
      height={24}
      className={`shrink-0 rounded-md object-contain ${className}`}
    />
  );
}

/**
 * Official GitHub Octocat mark (extracted directly from @cavos/kit).
 */
export function GitHubLogo({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-label="GitHub"
      role="img"
      className={`shrink-0 ${className}`}
      {...props}
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

/**
 * Official Stellar network orbit mark.
 */
export function StellarLogo({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-label="Stellar"
      role="img"
      className={`shrink-0 ${className}`}
      {...props}
    >
      <path d="M21 6l-17 7v-1c-.004 -1.259 .234 -2.5 .81 -3.62c1.363 -2.686 4.178 -4.378 7.19 -4.38a7.5 7.5 0 0 1 2.61 .46" />
      <path d="M9.38 19.54a8 8 0 0 0 9.81 -3.92c.576 -1.12 .814 -2.361 .81 -3.62v-1l-17 7" />
    </svg>
  );
}
