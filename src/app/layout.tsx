import type { Metadata } from "next";
import Link from "next/link";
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
      <body className="min-h-screen flex flex-col bg-white text-[#111113]">
        <header className="sticky top-0 z-30 border-b border-[#ebebee] bg-white/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4 sm:px-6">
            <Link
              href="/"
              className="flex items-baseline gap-2.5 text-[15px] font-semibold tracking-tight text-[#111113] hover:opacity-75 transition-opacity"
            >
              <span>ZeroCatch</span>
              <span className="text-xs font-normal text-[#9a9aa2]">Canada</span>
            </Link>

            <nav className="flex items-center gap-6 text-[13px] text-[#68686f]">
              <Link href="/" className="hover:text-[#111113] transition-colors">
                Offers
              </Link>
              <Link href="/check" className="hover:text-[#111113] transition-colors">
                Check a promo
              </Link>
              <Link href="/#alerts" className="hover:text-[#111113] transition-colors">
                Alerts
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-24 border-t border-[#ebebee]">
          <div className="mx-auto flex max-w-4xl flex-col gap-2 px-5 py-8 text-xs text-[#9a9aa2] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>ZeroCatch · Independent math, no sponsored rankings.</span>
            <span>Verify final terms directly with the bank before opening.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
