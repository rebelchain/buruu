"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FaqItem {
  q: string;
  intro?: string;
  steps?: Array<{ label: string; text: string }>;
  note?: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    q: "How does a Buruu bounty work from start to finish?",
    steps: [
      {
        label: "Fund one escrow:",
        text: "Maintainer signs in with GitHub via Cavos, creates a bounty, and funds one Classic USDC Trustless Work V1 escrow on Stellar Testnet.",
      },
      {
        label: "Prove the bug (20% USDC):",
        text: "Bug Prover opens a PR labeled stage:prove-bug with a failing test. GitHub Actions confirms FAIL, locks the file's SHA-256 hash, and releases Milestone 1 automatically.",
      },
      {
        label: "Block test tampering (422):",
        text: "Any fix PR that edits or deletes the locked test file fails SHA-256 verification with 422 TEST_HASH_MISMATCH and triggers zero payouts.",
      },
      {
        label: "Ship the real fix (80% USDC):",
        text: "Bug Fixer opens a PR labeled stage:fix-bug that fixes production code while keeping the test file identical byte-for-byte. Once CI passes, Milestone 2 releases automatically.",
      },
    ],
  },
  {
    q: "What stops a fixer from editing or deleting the failing test to pass CI?",
    intro:
      "Buruu never trusts a plain 'CI passed' signal. Milestone 1 records the exact test file path and 64-character SHA-256 digest; on Milestone 2, the CI Attestor requires a byte-for-byte match before signing anything. Changing even one character returns 422 TEST_HASH_MISMATCH and blocks the payout.",
  },
  {
    q: "Do I need a browser wallet extension or seed phrase?",
    intro:
      "No. Sign in with GitHub and Cavos (@cavos/kit) creates a Stellar Testnet G... wallet for you and sponsors your base reserve and Classic USDC trustline. Contributors never need Freighter or Lobstr, and anyone can inspect live proofs in Read-Only mode without signing in.",
  },
  {
    q: "What do I need to create and fund a live Stellar Testnet bounty?",
    steps: [
      {
        label: "Activate your Cavos wallet:",
        text: "Sign in with GitHub and click Activate USDC Trustline in the wallet drawer.",
      },
      {
        label: "Fund the Maintainer address:",
        text: "Send free Testnet USDC to your G... address from Circle Faucet (faucet.circle.com, select Stellar), plus a small Testnet XLM balance for Soroban transaction fees (~0.01 XLM per tx).",
      },
      {
        label: "Verify contributor trustlines:",
        text: "Confirm the Reviewer and Developer G... addresses have active Classic Testnet USDC trustlines.",
      },
    ],
    note: "Only the Maintainer needs funds; Reviewers and Developers need zero balance to receive payouts.",
  },
  {
    q: "How do I wire my GitHub repository for automatic CI payouts?",
    steps: [
      {
        label: "Add the workflow:",
        text: "Copy .github/workflows/bounty-verify.yml into your repository.",
      },
      {
        label: "Create two PR labels:",
        text: "Add stage:prove-bug and stage:fix-bug under Issues -> Labels.",
      },
      {
        label: "Configure Actions variables & secret:",
        text: "Set Variable BURUU_WEBHOOK_URL (https://buruu.vercel.app/api/webhooks/ci-proof), Variable BURUU_BOUNTY_ID (your funded bounty UUID), and Secret BURUU_WEBHOOK_SECRET (matching the server HMAC secret).",
      },
      {
        label: "Deploy, fund, and open PRs:",
        text: "After Deploy Escrow and Fund Escrow succeed on Buruu, labeled PRs trigger both milestone payouts automatically with no manual approval button.",
      },
    ],
  },
  {
    q: "Who holds the escrowed USDC while a bounty is active?",
    intro:
      "Funds sit on-chain inside a Trustless Work V1 Multi-Release Soroban escrow contract on Stellar Testnet, never in a Buruu custody wallet. The backend CI Attestor only holds milestone release authority for verified HMAC-signed CI proofs, while the Maintainer retains the disputeResolver role. Trustless Work deducts a 0.3% protocol fee on released milestones.",
  },
  {
    q: "Does Buruu use real money, and how can I try it in 30 seconds?",
    intro:
      "No. Buruu runs strictly on Stellar Testnet with free Testnet USDC (tested by the team, not externally audited). Click Live Proof in the top bar to inspect verified Stellar Testnet transactions on Stellar Expert and test the local Simulate Tampered Hash (422) guardrail with zero login.",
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
                <div className="space-y-2.5 pb-4 pr-4 text-[0.875rem] leading-[1.6] text-ink-muted sm:pr-6">
                  {item.intro && <p>{item.intro}</p>}
                  {item.steps && (
                    <ol className="space-y-2">
                      {item.steps.map((step, stepIdx) => (
                        <li key={step.label} className="flex items-start gap-2.5">
                          <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-elevated font-mono text-[11px] font-medium text-ink tabular-nums">
                            {stepIdx + 1}
                          </span>
                          <span>
                            <strong className="font-medium text-ink">
                              {step.label}
                            </strong>{" "}
                            {step.text}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                  {item.note && (
                    <p className="text-xs text-ink-subtle">{item.note}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
