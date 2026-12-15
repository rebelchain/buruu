import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { BuruuLogo, StatusRing } from "@/components/icons";

export function AppFooter() {
  return (
    <footer className="mt-14 border-t border-line-subtle bg-canvas/60">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/" className="inline-flex items-center gap-1.5 font-medium text-ink">
            <BuruuLogo className="h-4 w-4" />
            <span>Buruu</span>
          </Link>
          <span className="text-line" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <StatusRing tone="positive" className="h-2.5 w-2.5" />
            <span>Stellar Testnet (Non-production USDC)</span>
          </span>
        </div>

        <nav aria-label="Footer links" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/bounties" className="transition-colors hover:text-ink">
            Open App
          </Link>
          <Link href="/bounties/demo-showcase" className="transition-colors hover:text-ink">
            Demo Proof
          </Link>
          <Link href="/bounties/new" className="transition-colors hover:text-ink">
            New Bounty
          </Link>
          <a
            href="https://github.com/rebelchain/buruu"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 transition-colors hover:text-ink"
          >
            <span>GitHub</span>
            <ExternalLink className="h-3 w-3" strokeWidth={1.65} />
          </a>
          <a
            href="https://stellar.expert/explorer/testnet"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 transition-colors hover:text-ink"
          >
            <span>Stellar Expert</span>
            <ExternalLink className="h-3 w-3" strokeWidth={1.65} />
          </a>
        </nav>
      </div>
    </footer>
  );
}
