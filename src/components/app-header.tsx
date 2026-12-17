"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  GitBranch,
  Loader2,
  LogOut,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  Wallet,
  X,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { useBuruuWallet } from "@/components/wallet-provider";
import { CopyChip, truncateMiddle } from "@/components/copy-chip";
import { BuruuLogo, HashMatchIcon, SealLockIcon, StatusRing } from "@/components/icons";

interface AppHeaderProps {
  isSimulated?: boolean;
}

export function AppHeader({ isSimulated = false }: AppHeaderProps) {
  const pathname = usePathname();
  const isNewBountyPage = pathname === "/bounties/new";
  const { theme, toggleTheme } = useTheme();
  const wallet = useBuruuWallet();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [trustlineTx, setTrustlineTx] = useState<string | null>(null);

  const errorBanner = wallet.actionError || wallet.authError;

  async function handleLogin() {
    try {
      await wallet.loginWithGithub();
    } catch {
      // Handled by wallet.actionError
    }
  }

  async function handleProvision() {
    try {
      await wallet.provisionAccount();
    } catch {
      // Handled by wallet.actionError
    }
  }

  async function handleTrustline() {
    try {
      const tx = await wallet.activateUsdcTrustline();
      setTrustlineTx(tx);
    } catch {
      // Handled by wallet.actionError
    }
  }

  return (
    <>
      <header className="sticky top-0 z-30 h-[60px] border-b border-line-subtle bg-canvas/80 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Wordmark + Instrument Network & Mode Tags */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              className="flex min-h-[44px] items-center gap-2 text-base font-medium tracking-[-0.02em] text-ink"
            >
              <BuruuLogo className="h-6 w-6" />
              <span>Buruu</span>
            </Link>

            <span
              data-testid="network-badge"
              className="instrument-tag inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-ink-muted"
            >
              <StatusRing tone="positive" />
              <span>Stellar Testnet</span>
            </span>

            <span
              data-testid="mode-badge"
              className="instrument-tag hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-ink sm:inline-flex"
            >
              <StatusRing tone={wallet.isAuthenticated ? "positive" : "gilt"} />
              <span>
                {wallet.isAuthenticated
                  ? "Live Wallet"
                  : isSimulated
                    ? "Demo Mode"
                    : "Read-Only"}
              </span>
            </span>
          </div>

          {/* Right: Desktop Controls */}
          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              data-testid="theme-toggle"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink transition-[background-color,border-color] duration-200 hover:bg-surface-hover"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" strokeWidth={1.65} />
              ) : (
                <Sun className="h-4 w-4" strokeWidth={1.65} />
              )}
            </button>

            <button
              type="button"
              data-testid="wallet-trigger"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-[0.84rem] font-medium text-ink transition-[background-color,border-color] duration-200 hover:bg-surface-hover"
            >
              {wallet.isAuthenticated && wallet.address ? (
                <>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      wallet.isReady ? "bg-positive" : "bg-brand-gilt"
                    }`}
                    aria-hidden="true"
                  />
                  <code className="font-mono text-xs text-ink">
                    {truncateMiddle(wallet.address, 5, 4)}
                  </code>
                </>
              ) : (
                <>
                  <GitBranch className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
                  <span>Sign in with GitHub</span>
                </>
              )}
            </button>

            {isNewBountyPage ? (
              <span
                data-testid="new-bounty-cta"
                aria-current="page"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface-raised px-4 text-[0.84rem] font-medium text-ink-muted"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>New Bounty</span>
              </span>
            ) : (
              <Link
                href="/bounties/new"
                data-testid="new-bounty-cta"
                className="cta-pill inline-flex h-9 items-center gap-1.5 rounded-full bg-action-bg px-4 text-[0.84rem] font-semibold text-action-ink hover:bg-action-hover"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>New Bounty</span>
              </Link>
            )}
          </div>

          {/* Right: Mobile Controls (>= 44x44 touch targets) */}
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
              <span className="text-sm font-medium text-ink">Workspace</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-hover hover:text-ink"
              >
                <X className="h-5 w-5" strokeWidth={1.65} />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              <span className="instrument-tag inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-ink">
                <StatusRing tone={wallet.isAuthenticated ? "positive" : "gilt"} />
                <span>
                  {wallet.isAuthenticated
                    ? "Live Cavos Wallet"
                    : isSimulated
                      ? "Demo Mode · No Wallet Required"
                      : "Read-Only · Stellar Testnet"}
                </span>
              </span>

              <Link
                href="/bounties"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-ink hover:bg-surface-hover"
              >
                Bounty Board
              </Link>

              <button
                type="button"
                data-testid="wallet-trigger-mobile"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setDrawerOpen(true);
                }}
                className="flex min-h-[44px] items-center justify-between rounded-full border border-line bg-surface-raised px-4 text-sm font-medium text-ink hover:bg-surface-hover"
              >
                <span className="inline-flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-ink-muted" strokeWidth={1.65} />
                  <span>
                    {wallet.isAuthenticated && wallet.address
                      ? truncateMiddle(wallet.address, 5, 4)
                      : "Sign in with GitHub"}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 text-ink-muted" strokeWidth={1.65} />
              </button>

              <Link
                href="/bounties/new"
                onClick={() => setMobileMenuOpen(false)}
                className="cta-pill flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-action-bg px-4 text-sm font-semibold text-action-ink hover:bg-action-hover"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
                <span>New Bounty</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Cavos Seedless Wallet Onboarding Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50"
          role="dialog"
          aria-modal="true"
          aria-label="Cavos GitHub Wallet Onboarding"
          data-testid="wallet-drawer"
        >
          <div
            className="fixed inset-0 bg-overlay"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-line bg-surface p-6">
            <div className="flex items-start justify-between border-b border-line pb-4">
              <div>
                <h2 className="text-lg font-medium tracking-[-0.015em] text-ink">
                  Cavos Seedless Wallet
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  GitHub OAuth to sponsored Stellar Testnet G... account and USDC trustline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close wallet drawer"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-hover hover:text-ink"
              >
                <X className="h-5 w-5" strokeWidth={1.65} />
              </button>
            </div>

            <div className="mt-5 flex-1 space-y-4 overflow-y-auto">
              {errorBanner && (
                <div className="flex items-start gap-2 rounded-xl border border-negative/35 bg-negative/10 p-3.5 text-xs text-negative">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-medium">Wallet action failed</p>
                    <p className="break-words [overflow-wrap:anywhere] text-ink-muted">
                      {errorBanner}
                    </p>
                  </div>
                </div>
              )}

              {wallet.actionBusy && (
                <div className="flex items-center gap-2 rounded-xl border border-brand-gilt/40 bg-brand-gilt-glow p-3.5 text-xs text-ink">
                  <Loader2 className="h-4 w-4 animate-spin text-brand-gilt" strokeWidth={1.75} />
                  <span>{wallet.actionBusy}</span>
                </div>
              )}

              {wallet.isAuthenticated && wallet.address ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-line bg-surface-raised p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-ink">
                        Connected Stellar Account
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          wallet.isReady
                            ? "border-positive/35 bg-positive/10 text-positive"
                            : "border-brand-gilt/40 bg-brand-gilt-glow text-brand-gilt"
                        }`}
                      >
                        {wallet.isReady ? "On-chain Ready" : "Undeployed"}
                      </span>
                    </div>

                    <CopyChip
                      label="G"
                      value={wallet.address}
                      head={8}
                      tail={6}
                      fullWidth
                    />

                    <div className="flex items-center justify-between border-t border-line pt-3 text-xs tabular-nums">
                      <span className="text-ink-muted">Testnet USDC Balance</span>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-ink">
                          {wallet.usdcBalance !== null
                            ? `${Number(wallet.usdcBalance).toFixed(2)} USDC`
                            : "--"}
                        </span>
                        <button
                          type="button"
                          onClick={() => void wallet.refreshUsdcBalance()}
                          aria-label="Refresh USDC balance"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover hover:text-ink"
                        >
                          <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.65} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Step 2: Provision if undeployed */}
                  {wallet.isUndeployed && (
                    <button
                      type="button"
                      disabled={Boolean(wallet.actionBusy)}
                      onClick={() => void handleProvision()}
                      className="cta-pill flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-action-bg px-4 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-60"
                    >
                      <span>Create Sponsored G... Account</span>
                      <ArrowRight className="cta-arrow h-4 w-4" strokeWidth={1.75} />
                    </button>
                  )}

                  {/* Step 3: Activate USDC Trustline */}
                  <button
                    type="button"
                    disabled={Boolean(wallet.actionBusy)}
                    onClick={() => void handleTrustline()}
                    className="instrument-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-medium text-ink disabled:opacity-60"
                  >
                    <HashMatchIcon className="h-4 w-4 text-positive" />
                    <span>
                      {wallet.hasUsdcTrustline
                        ? "Re-verify Testnet USDC Trustline"
                        : "Activate Testnet USDC Trustline"}
                    </span>
                  </button>

                  {trustlineTx && (
                    <div className="rounded-lg border border-positive/30 bg-positive/10 p-3 text-xs text-positive">
                      USDC trustline confirmed ({truncateMiddle(trustlineTx, 8, 6)}).
                    </div>
                  )}

                  {/* Faucet Guidance if balance is 0 */}
                  {(wallet.usdcBalance === null || Number(wallet.usdcBalance) === 0) && (
                    <div className="rounded-xl border border-line bg-surface-raised p-3.5 text-xs text-ink-muted space-y-2">
                      <div className="flex items-center gap-1.5 font-medium text-ink">
                        <Wallet className="h-3.5 w-3.5 text-route-violet" strokeWidth={1.65} />
                        <span>Need Testnet USDC?</span>
                      </div>
                      <p className="leading-relaxed">
                        Activate your USDC trustline first, then request Testnet USDC from Circle Faucet to fund escrows.
                      </p>
                      <a
                        href="https://faucet.circle.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-ink underline underline-offset-4 hover:text-brand-gilt"
                      >
                        <span>Open Circle Testnet USDC Faucet</span>
                        <ExternalLink className="h-3 w-3" strokeWidth={1.65} />
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="rounded-xl border border-line bg-surface-raised p-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-ink">
                      <SealLockIcon className="h-4 w-4 text-brand-gilt" />
                      <span>No browser extension or seed phrase required</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                      You can inspect all Demo Mode proofs without signing in. Connect GitHub via Cavos only when deploying or funding a live Stellar Testnet escrow.
                    </p>
                  </div>

                  <ol className="space-y-3 text-sm">
                    <li className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5">
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-raised text-xs font-medium text-ink">
                        1
                      </span>
                      <div>
                        <p className="font-medium text-ink">Authenticate with GitHub</p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          Cavos derives your deterministic Stellar Testnet signer from your GitHub identity.
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5">
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-raised text-xs font-medium text-ink">
                        2
                      </span>
                      <div>
                        <p className="font-medium text-ink">Provision sponsored G... account</p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          Calls <code className="font-mono text-ink">wallet.create()</code> so base XLM reserve is covered automatically.
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5">
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-raised text-xs font-medium text-ink">
                        3
                      </span>
                      <div>
                        <p className="font-medium text-ink">Activate Testnet USDC trustline</p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          Calls <code className="font-mono text-ink">wallet.addTrustline()</code> for Classic Testnet USDC issuer.
                        </p>
                      </div>
                    </li>
                  </ol>
                </>
              )}
            </div>

            <div className="mt-4 border-t border-line pt-4">
              {wallet.isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    wallet.logout();
                    setTrustlineTx(null);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-line bg-surface-raised px-4 text-sm font-medium text-ink transition-[background-color,border-color] duration-200 hover:bg-surface-hover"
                >
                  <LogOut className="h-4 w-4 text-ink-muted" strokeWidth={1.65} />
                  <span>Sign out</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!wallet.isConfigured || Boolean(wallet.actionBusy) || wallet.isLoading}
                    onClick={() => void handleLogin()}
                    className="cta-pill flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-action-bg px-4 text-sm font-semibold text-action-ink hover:bg-action-hover disabled:opacity-60"
                  >
                    {wallet.isLoading || wallet.actionBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                    ) : (
                      <GitBranch className="h-4 w-4" strokeWidth={1.75} />
                    )}
                    <span>
                      {wallet.isConfigured
                        ? "Sign in with GitHub (Cavos)"
                        : "Set NEXT_PUBLIC_CAVOS_APP_ID to Enable"}
                    </span>
                  </button>
                  {!wallet.isConfigured && (
                    <p className="mt-2 text-center text-[11px] text-ink-subtle">
                      Add NEXT_PUBLIC_CAVOS_APP_ID in .env.local for live OAuth. Demo Mode works without login.
                    </p>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
