import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { BuruuWalletProvider } from "@/components/wallet-provider";

const inter = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "300 600",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Buruu | CI-Verified Dual-Payout Bug Bounties on Stellar",
  description:
    "Trustless Work V1 Multi-Release Escrow + Cavos seedless wallets + GitHub Actions SHA-256 CI attestation on Stellar Testnet.",
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('buruu-theme');
    var theme = stored === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
  } catch (e) {
    document.documentElement.dataset.theme = 'light';
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" className={inter.variable} suppressHydrationWarning>
      <body
        className="relative min-h-screen bg-canvas text-ink antialiased selection:bg-brand-gilt-tint selection:text-ink"
        suppressHydrationWarning
      >
        <div className="ambient-backdrop" aria-hidden="true" />
        <div className="ambient-grid" aria-hidden="true" />
        <script
          id="buruu-theme-init"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
        <div className="relative z-10">
          <ThemeProvider>
            <BuruuWalletProvider>{children}</BuruuWalletProvider>
          </ThemeProvider>
        </div>
      </body>
    </html>
  );
}
