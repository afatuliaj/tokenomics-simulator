import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tokenomics Simulator | Simplicity Group",
  description:
    "Model token price impact using real AMM mechanics. Simulate sell pressure from vesting unlocks and buy pressure from token utility.",
  openGraph: {
    title: "Tokenomics Simulator | Simplicity Group",
    description:
      "Model token price impact using real AMM mechanics. Free tool by Simplicity Group.",
    siteName: "Simplicity Group",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-sg-bg text-sg-text">
        {children}
      </body>
    </html>
  );
}
