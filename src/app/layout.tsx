import type { Metadata } from "next";
import Link from "next/link";
import { DM_Sans, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ZeroCatch — Canadian Offers After the Fine Print",
  description:
    "Net cash value on Canadian bank, brokerage, telecom, and fintech sign-up bonuses after monthly fees and lockups.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[#f6f4ef] text-[#141413]">
        <header className="sticky top-0 z-30 border-b border-[#e3dfd6] bg-[#f6f4ef]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-5 py-4 sm:px-6">
            <Link
              href="/"
              className="flex items-baseline gap-2.5 group"
            >
              <span className="font-serif-display text-[22px] leading-none tracking-tight text-[#141413] group-hover:opacity-75 transition-opacity">
                ZeroCatch
              </span>
              <span className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#8c867c]">
                CA
              </span>
            </Link>

            <nav className="flex items-center gap-6 text-[13px] text-[#57534e]">
              <Link href="/" className="hover:text-[#141413] transition-colors">
                Offers
              </Link>
              <Link href="/check" className="hover:text-[#141413] transition-colors">
                Check a promo
              </Link>
              <Link href="/#alerts" className="hover:text-[#141413] transition-colors">
                Alerts
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-20 border-t border-[#e3dfd6]">
          <div className="mx-auto flex max-w-4xl flex-col gap-2 px-5 py-8 text-xs text-[#8c867c] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>ZeroCatch · Independent math, no sponsored rankings.</span>
            <span>Always confirm live terms directly on the provider&apos;s page.</span>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
