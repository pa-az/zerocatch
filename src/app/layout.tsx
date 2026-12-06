import type { Metadata } from "next";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ZeroCatch — Canadian Bank & Brokerage Offers After the Fine Print",
  description:
    "Net cash value on Canadian bank and brokerage sign-up bonuses after monthly fees, cash lockup, and clawback terms.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col text-[#0f172a]">
        <header className="sticky top-0 z-30 border-b border-[#e6eaf0]/80 bg-[#f8f9fb]/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4 sm:px-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-[#0f172a] hover:opacity-75 transition-opacity"
            >
              <span className="h-2 w-2 rounded-full bg-[#0d8a58] shadow-[0_0_0_3px_rgba(13,138,88,0.14)]" />
              <span>ZeroCatch</span>
              <span className="text-xs font-normal text-[#94a3b8]">Canada</span>
            </Link>

            <nav className="flex items-center gap-6 text-[13px] text-[#475569]">
              <Link href="/" className="hover:text-[#0f172a] transition-colors">
                Offers
              </Link>
              <Link href="/check" className="hover:text-[#0f172a] transition-colors">
                Check a promo
              </Link>
              <Link href="/#alerts" className="hover:text-[#0f172a] transition-colors">
                Alerts
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-20 border-t border-[#e6eaf0]">
          <div className="mx-auto flex max-w-4xl flex-col gap-2 px-5 py-8 text-xs text-[#94a3b8] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>ZeroCatch · Independent math, no sponsored rankings.</span>
            <span>Verify final terms directly with the bank before opening.</span>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
