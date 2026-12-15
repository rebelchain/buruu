"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQ_ITEMS = [
  {
    q: "Why lock the reproduction test's SHA-256 hash?",
    a: "Naive 'CI passed' webhooks can be gamed by editing or deleting the failing test. Buruu hashes the exact reproduction test file during Milestone 1 (FAIL) and requires a byte-for-byte identical SHA-256 on Milestone 2 (PASS), rejecting any modified test with 422 TEST_HASH_MISMATCH.",
  },
  {
    q: "Do I need Freighter, Lobstr, or a seed phrase to use Buruu?",
    a: "No. Cavos (@cavos/kit) derives a sponsored Stellar Testnet G... account directly from GitHub login and activates the Classic Testnet USDC trustline. Judges can inspect Demo Mode proofs without signing in at all.",
  },
  {
    q: "Why Trustless Work V1 Multi-Release instead of a custom Soroban contract?",
    a: "Trustless Work V1 provides a single standardized Multi-Release Escrow with separate on-chain roles: the backend CI Attestor acts as approver/releaseSigner for deterministic milestone payouts, while the Maintainer retains disputeResolver authority.",
  },
  {
    q: "Is Buruu running on Stellar Mainnet or Stellar Testnet?",
    a: "Strictly Stellar Testnet using Classic Testnet USDC. No real funds or Mainnet payouts are involved, and every simulated demo record is explicitly labeled Demo Mode · Simulated.",
  },
  {
    q: "How can I verify the anti-tamper guardrail right now?",
    a: "Open the Demo Proof (/bounties/demo-showcase) and click Simulate Tampered Hash (422) followed by Simulate Matching Fix (200) to observe the deterministic rejection and audit log update with zero wallet setup.",
  },
];

export function LandingFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-20">
      <div className="mb-4 space-y-1">
        <h2
          id="faq-heading"
          className="text-[1.25rem] font-normal tracking-[-0.02em] text-ink sm:text-[1.35rem]"
        >
          Frequently asked questions
        </h2>
        <p className="text-sm text-ink-muted">
          Core architecture, escrow security, and Stellar Testnet verification rules.
        </p>
      </div>

      <div className="surface-card divide-y divide-line rounded-[14px] px-5 sm:px-6">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex min-h-[52px] w-full items-center justify-between gap-4 py-3.5 text-left text-sm font-medium text-ink transition-colors hover:text-brand-gilt"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-ink-subtle transition-transform duration-200 ${
                    isOpen ? "rotate-180 text-brand-gilt" : ""
                  }`}
                  strokeWidth={1.65}
                />
              </button>
              {isOpen && (
                <p className="pb-4 pr-6 text-[0.875rem] leading-[1.6] text-ink-muted">
                  {item.a}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
