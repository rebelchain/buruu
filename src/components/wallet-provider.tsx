"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { CavosProvider, useCavos } from "@cavos/kit/react";
import { USDC_ASSET_CODE, USDC_TESTNET_ISSUER } from "@/lib/constants";
import { normalizeConfiguredEnv } from "@/lib/env";
import { useTheme } from "@/components/theme-provider";

export interface BuruuWalletContextValue {
  isConfigured: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  address: string | null;
  isUndeployed: boolean;
  isReady: boolean;
  usdcBalance: string | null;
  hasUsdcTrustline: boolean | null;
  authError: string | null;
  actionBusy: string | null;
  actionError: string | null;
  loginWithGithub: () => Promise<void>;
  provisionAccount: () => Promise<void>;
  activateUsdcTrustline: () => Promise<string>;
  refreshUsdcBalance: () => Promise<void>;
  signXdr: (unsignedXdr: string) => Promise<string>;
  logout: () => void;
  clearErrors: () => void;
}

const defaultWalletValue: BuruuWalletContextValue = {
  isConfigured: false,
  isAuthenticated: false,
  isLoading: false,
  address: null,
  isUndeployed: false,
  isReady: false,
  usdcBalance: null,
  hasUsdcTrustline: null,
  authError: null,
  actionBusy: null,
  actionError: null,
  loginWithGithub: async () => {
    throw new Error("NEXT_PUBLIC_CAVOS_APP_ID is not configured in .env.local");
  },
  provisionAccount: async () => {
    throw new Error("Cavos wallet is not configured");
  },
  activateUsdcTrustline: async () => {
    throw new Error("Cavos wallet is not configured");
  },
  refreshUsdcBalance: async () => {},
  signXdr: async () => {
    throw new Error("Cavos wallet is not connected");
  },
  logout: () => {},
  clearErrors: () => {},
};

const BuruuWalletContext = createContext<BuruuWalletContextValue>(defaultWalletValue);
const OAUTH_RETURN_PATH_KEY = "buruu_oauth_return_path";

function CavosWalletBridge({ children }: { children: ReactNode }) {
  const router = useRouter();
  const cavos = useCavos();
  const [usdcBalance, setUsdcBalance] = useState<string | null>(null);
  const [hasUsdcTrustline, setHasUsdcTrustline] = useState<boolean | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const stellarWallet =
    cavos.wallet && cavos.wallet.chain === "stellar" ? cavos.wallet : null;

  const refreshUsdcBalance = useCallback(async () => {
    if (!stellarWallet) {
      setUsdcBalance(null);
      setHasUsdcTrustline(null);
      return;
    }
    try {
      const bal = await stellarWallet.tokenBalance({
        code: USDC_ASSET_CODE,
        issuer: USDC_TESTNET_ISSUER,
      });
      setUsdcBalance(bal);
      if (Number(bal) > 0) {
        setHasUsdcTrustline(true);
      }
    } catch {
      setUsdcBalance(null);
    }
  }, [stellarWallet]);

  useEffect(() => {
    if (cavos.isAuthenticated && stellarWallet && cavos.walletStatus.isReady) {
      void refreshUsdcBalance();
    } else if (!cavos.isAuthenticated) {
      setUsdcBalance(null);
      setHasUsdcTrustline(null);
    }
  }, [
    cavos.isAuthenticated,
    cavos.walletStatus.isReady,
    stellarWallet,
    refreshUsdcBalance,
  ]);

  useEffect(() => {
    if (cavos.isAuthenticated && !cavos.isLoading && typeof window !== "undefined") {
      const returnPath = window.sessionStorage.getItem(OAUTH_RETURN_PATH_KEY);
      if (returnPath) {
        window.sessionStorage.removeItem(OAUTH_RETURN_PATH_KEY);
        if (
          returnPath.startsWith("/") &&
          !returnPath.startsWith("//") &&
          returnPath !== window.location.pathname + window.location.search + window.location.hash
        ) {
          router.replace(returnPath);
        }
      }
    }
  }, [cavos.isAuthenticated, cavos.isLoading, router]);

  const clearErrors = useCallback(() => {
    setActionError(null);
    cavos.clearAuthError();
  }, [cavos]);

  const loginWithGithub = useCallback(async () => {
    setActionError(null);
    setActionBusy("Connecting GitHub via Cavos...");
    const previousPath =
      typeof window !== "undefined"
        ? window.location.pathname + window.location.search + window.location.hash
        : null;
    const shouldPinRootPath =
      typeof window !== "undefined" && window.location.pathname !== "/";

    try {
      if (shouldPinRootPath && previousPath) {
        // @cavos/kit@0.7.1 web CavosProvider.login() ignores config.redirectUri and
        // hardcodes window.location.origin + window.location.pathname. Temporarily
        // pin the pathname to "/" so Cavos always receives the registered root origin.
        window.sessionStorage.setItem(OAUTH_RETURN_PATH_KEY, previousPath);
        window.history.replaceState(window.history.state, "", "/");
      }
      await cavos.login("github");
    } catch (err) {
      if (shouldPinRootPath && previousPath) {
        window.history.replaceState(window.history.state, "", previousPath);
        window.sessionStorage.removeItem(OAUTH_RETURN_PATH_KEY);
      }
      const msg =
        err instanceof Error ? err.message : "GitHub sign-in was cancelled or failed";
      setActionError(msg);
      throw err;
    } finally {
      setActionBusy(null);
    }
  }, [cavos]);

  const provisionAccount = useCallback(async () => {
    if (!stellarWallet) {
      throw new Error("Sign in with GitHub first");
    }
    setActionError(null);
    setActionBusy("Creating sponsored Stellar G... account...");
    try {
      await stellarWallet.create();
      await refreshUsdcBalance();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to create Stellar account";
      setActionError(msg);
      throw err;
    } finally {
      setActionBusy(null);
    }
  }, [stellarWallet, refreshUsdcBalance]);

  const activateUsdcTrustline = useCallback(async () => {
    if (!stellarWallet) {
      throw new Error("Sign in with GitHub first");
    }
    setActionError(null);
    setActionBusy("Activating Testnet USDC trustline...");
    try {
      if (cavos.walletStatus.isUndeployed) {
        await stellarWallet.create();
      }
      const txHash = await stellarWallet.addTrustline({
        code: USDC_ASSET_CODE,
        issuer: USDC_TESTNET_ISSUER,
      });
      setHasUsdcTrustline(true);
      await refreshUsdcBalance();
      return txHash;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to add Testnet USDC trustline";
      setActionError(msg);
      throw err;
    } finally {
      setActionBusy(null);
    }
  }, [stellarWallet, cavos.walletStatus.isUndeployed, refreshUsdcBalance]);

  const signXdr = useCallback(
    async (unsignedXdr: string) => {
      if (!stellarWallet) {
        throw new Error("Connect your Cavos Stellar wallet before signing");
      }
      if (cavos.walletStatus.isUndeployed) {
        await stellarWallet.create();
      }
      return stellarWallet.signXdr(unsignedXdr);
    },
    [stellarWallet, cavos.walletStatus.isUndeployed]
  );

  const value: BuruuWalletContextValue = {
    isConfigured: true,
    isAuthenticated: cavos.isAuthenticated,
    isLoading: cavos.isLoading,
    address: cavos.address,
    isUndeployed: cavos.walletStatus.isUndeployed,
    isReady: cavos.walletStatus.isReady,
    usdcBalance,
    hasUsdcTrustline,
    authError: cavos.authError,
    actionBusy,
    actionError,
    loginWithGithub,
    provisionAccount,
    activateUsdcTrustline,
    refreshUsdcBalance,
    signXdr,
    logout: cavos.logout,
    clearErrors,
  };

  return (
    <BuruuWalletContext.Provider value={value}>
      {children}
    </BuruuWalletContext.Provider>
  );
}

export function BuruuWalletProvider({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const appId = normalizeConfiguredEnv(process.env.NEXT_PUBLIC_CAVOS_APP_ID);
  const appSalt = process.env.NEXT_PUBLIC_CAVOS_APP_SALT || "buruu-testnet-v1";
  const network =
    process.env.NEXT_PUBLIC_CAVOS_NETWORK === "mainnet" ? "mainnet" : "testnet";

  if (!appId) {
    return (
      <BuruuWalletContext.Provider value={defaultWalletValue}>
        {children}
      </BuruuWalletContext.Provider>
    );
  }

  const redirectUri =
    typeof window !== "undefined" ? `${window.location.origin}/` : undefined;

  return (
    <CavosProvider
      config={{
        appId,
        chains: ["stellar"],
        defaultChain: "stellar",
        network,
        appSalt,
        redirectUri,
      }}
      modal={{
        appName: "Buruu",
        providers: ["github"],
        theme,
      }}
    >
      <CavosWalletBridge>{children}</CavosWalletBridge>
    </CavosProvider>
  );
}

export function useBuruuWallet() {
  return useContext(BuruuWalletContext);
}
