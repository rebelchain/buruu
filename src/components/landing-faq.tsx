"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQ_ITEMS = [
  {
    q: "How does a Buruu bounty work from start to finish?",
    a: "A Maintainer funds one Classic USDC escrow on Stellar Testnet. First, a Bug Prover opens a PR labeled stage:prove-bug with a failing reproduction test; GitHub Actions confirms the failure, locks the test file's SHA-256 hash, and automatically releases 20% USDC. Next, a Bug Fixer opens a PR labeled stage:fix-bug that fixes the bug without touching the locked test file; once CI passes with the identical SHA-256 hash, the remaining 80% USDC releases automatically.",
  },
  {
    q: "What stops a fixer from editing or deleting the failing test to pass CI?",
    a: "Buruu never trusts a plain 'CI passed' signal. Milestone 1 records the exact test file path and 64-character SHA-256 digest. On Milestone 2, the CI Attestor requires a byte-for-byte match before signing anything. Changing even a single character in the test file returns 422 TEST_HASH_MISMATCH and blocks the payout.",
  },
  {
    q: "Do I need a browser wallet extension or seed phrase?",
    a: "No. Sign in with GitHub and Cavos (@cavos/kit) creates a Stellar Testnet G... wallet for you and sponsors your base reserve and Classic USDC trustline. Reviewers and Developers never need to buy XLM or install Freighter/Lobstr to receive payouts, and anyone can inspect live proofs in Read-Only mode without signing in.",
  },
  {
    q: "What do I need to create and fund a live Stellar Testnet bounty?",
    a: "Three steps: (1) Sign in with GitHub via Cavos and click Activate USDC Trustline in the wallet drawer. (2) Fund your Maintainer G... address with free Testnet USDC from Circle Faucet (faucet.circle.com, select Stellar) plus a small Testnet XLM balance for Soroban transaction fees (~0.01 XLM per tx). (3) Confirm the Reviewer and Developer G... addresses have active Classic Testnet USDC trustlines. Only the Maintainer needs funds; contributors need zero balance.",
  },
  {
    q: "How do I wire my GitHub repository for automatic CI payouts?",
    a: "Add .github/workflows/bounty-verify.yml to your repository, create two PR labels (stage:prove-bug and stage:fix-bug), and set three GitHub Actions entries: Variable BURUU_WEBHOOK_URL (https://buruu.vercel.app/api/webhooks/ci-proof), Variable BURUU_BOUNTY_ID (your funded bounty UUID), and Secret BURUU_WEBHOOK_SECRET (matching the server HMAC secret). After Deploy Escrow and Fund Escrow succeed, labeled PRs trigger payouts automatically.",
  },
  {
    q: "Who holds the escrowed USDC while a bounty is active?",
    a: "Funds are held on-chain inside a Trustless Work V1 Multi-Release Soroban escrow contract on Stellar Testnet, never in a Buruu custody wallet. The backend CI Attestor only holds milestone release authority for verified HMAC-signed CI proofs, while the Maintainer retains the disputeResolver role. Trustless Work deducts a 0.3% protocol fee on released milestones.",
  },
  {
    q: "Does Buruu use real money, and how can I try it in 30 seconds?",
    a: "No. Buruu runs strictly on Stellar Testnet with free Testnet USDC (tested by the team, not externally audited). Click Live Proof in the top bar to inspect verified Stellar Testnet transactions on Stellar Expert and test the local Simulate Tampered Hash (422) guardrail with zero login.",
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
          How dual-payout bounties work, what you need to fund one on Testnet, and how GitHub Actions triggers payouts.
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
