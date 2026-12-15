"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { StatusRing } from "@/components/icons";
import { GitHubLogo } from "@/components/sponsor-icons";

export function LandingNavbar() {
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 h-[60px] border-b border-line-subtle bg-canvas/80 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Wordmark + Testnet Tag */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              className="flex min-h-[44px] items-center gap-2 text-base font-medium tracking-[-0.02em] text-ink"
            >
              <span className="instrument-tag inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold text-ink">
                B
              </span>
              <span>Buruu</span>
            </Link>

            <span
              data-testid="network-badge"
              className="instrument-tag inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-ink-muted"
            >
              <StatusRing tone="positive" />
              <span>Stellar Testnet</span>
            </span>
          </div>

          {/* Center: Section Anchors + Repo */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-[0.84rem] font-medium text-ink-muted md:flex"
          >
            <a
              href="#how-it-works"
              className="transition-colors duration-150 hover:text-ink"
            >
              How it works
            </a>
            <a
              href="#faq"
              className="transition-colors duration-150 hover:text-ink"
            >
              FAQ
            </a>
            <a
              href="https://github.com/rebelchain/buruu"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 transition-colors duration-150 hover:text-ink"
            >
              <GitHubLogo className="h-3.5 w-3.5" />
              <span>GitHub</span>
            </a>
          </nav>

          {/* Right: Desktop Controls */}
          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              data-testid="theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="instrument-btn inline-flex h-9 w-9 items-center justify-center rounded-full text-ink"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" strokeWidth={1.65} />
              ) : (
                <Sun className="h-4 w-4" strokeWidth={1.65} />
              )}
            </button>

            <Link
              href="/bounties/demo-showcase"
              data-testid="landing-demo-cta"
              className="instrument-btn inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[0.84rem] font-medium text-ink"
            >
              <StatusRing tone="gilt" />
              <span>Demo Mode</span>
            </Link>

            <Link
              href="/bounties"
              data-testid="landing-open-app-cta"
              className="cta-pill inline-flex h-9 items-center gap-1.5 rounded-full bg-action-bg px-4 text-[0.84rem] font-semibold text-action-ink hover:bg-action-hover"
            >
              <span>Open App</span>
              <ArrowRight className="cta-arrow h-3.5 w-3.5" strokeWidth={1.85} />
            </Link>
          </div>

          {/* Right: Mobile Controls (>= 44x44px) */}
          <div className="flex items-center gap-1 md:hidden">
            <button
              type="button"
              data-testid="theme-toggle-mobile"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface-hover"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" strokeWidth={1.65} />
              ) : (
                <Sun className="h-4 w-4" strokeWidth={1.65} />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-surface-hover"
            >
              <Menu className="h-5 w-5" strokeWidth={1.65} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-overlay"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 flex w-72 max-w-[85vw] flex-col border-l border-line bg-surface p-5">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <span className="text-sm font-medium text-ink">Navigation</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-hover hover:text-ink"
              >
                <X className="h-5 w-5" strokeWidth={1.65} />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-ink hover:bg-surface-hover"
              >
                How it works
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-ink hover:bg-surface-hover"
              >
                FAQ
              </a>
              <a
                href="https://github.com/rebelchain/buruu"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-ink hover:bg-surface-hover"
              >
                <GitHubLogo className="h-4 w-4" />
                <span>GitHub Repository</span>
              </a>

              <div className="mt-3 space-y-2.5 border-t border-line pt-4">
                <Link
                  href="/bounties/demo-showcase"
                  onClick={() => setMobileMenuOpen(false)}
                  className="instrument-btn flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 text-sm font-medium text-ink"
                >
                  <StatusRing tone="gilt" />
                  <span>Demo Mode</span>
                </Link>
                <Link
                  href="/bounties"
                  onClick={() => setMobileMenuOpen(false)}
                  className="cta-pill flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-action-bg px-4 text-sm font-semibold text-action-ink hover:bg-action-hover"
                >
                  <span>Open App</span>
                  <ArrowRight className="cta-arrow h-4 w-4" strokeWidth={1.85} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
