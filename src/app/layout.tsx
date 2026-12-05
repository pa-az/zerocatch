import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "ZeroCatch — High-Value Canadian Bank & Brokerage Bonuses Without the Hidden Catch",
  description:
    "We read the fine print on Canadian bank and brokerage sign-up offers, calculate true net profit after fees and cash lockup, and give you a clean exit playbook.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col antialiased">
        <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-700 text-white font-bold text-sm shadow-xs group-hover:bg-emerald-800 transition-colors">
                ZC
              </span>
              <span className="text-lg font-bold tracking-tight text-zinc-900">
                ZeroCatch
              </span>
              <span className="hidden sm:inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                Canada · CAD
              </span>
            </Link>

            <nav className="flex items-center gap-5 text-sm font-medium text-zinc-600">
              <Link href="/#radar" className="hover:text-zinc-950 transition-colors">
                Offer Radar
              </Link>
              <Link href="/#analyzer" className="hover:text-zinc-950 transition-colors">
                Check Any Promo
              </Link>
              <Link
                href="/#alerts"
                className="rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors"
              >
                Get Alerts
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-16 border-t border-zinc-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 text-sm text-zinc-500 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-zinc-800">ZeroCatch</p>
              <p className="mt-0.5 text-xs text-zinc-500">
                Independent fine-print math for Canadian banking &amp; brokerage promos. No sponsored rankings.
              </p>
            </div>
            <p className="text-xs text-zinc-400 max-w-md sm:text-right">
              Not financial advice. Always verify live terms and expiry dates directly on the institution&apos;s official page before opening an account.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
