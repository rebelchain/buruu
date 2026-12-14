import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Buruu | CI-Verified Dual-Payout Bug Bounties on Stellar",
  description:
    "Trustless Work V1 Multi-Release Escrow + Cavos seedless wallets + GitHub Actions SHA-256 CI attestation on Stellar Testnet.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-neutral-950 text-neutral-100 antialiased">
        {children}
      </body>
    </html>
  );
}
