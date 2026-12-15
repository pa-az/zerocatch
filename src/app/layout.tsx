import type { Metadata } from "next";
import Link from "next/link";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://zerocatch.vercel.app"
).replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ZeroCatch — Canadian Offers After the Fine Print",
    template: "%s | ZeroCatch",
  },
  description:
    "Net cash value on Canadian bank, brokerage, telecom, and fintech sign-up bonuses after monthly fees and lockups.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_CA",
    siteName: "ZeroCatch",
    title: "ZeroCatch — Canadian Offers After the Fine Print",
    description:
      "Net cash value on Canadian bank, brokerage, telecom, and fintech sign-up bonuses after monthly fees and lockups.",
    url: SITE_URL,
  },
  twitter: {
    card: "summary",
    title: "ZeroCatch — Canadian Offers After the Fine Print",
    description:
      "Net cash value on Canadian bank, brokerage, telecom, and fintech sign-up bonuses after monthly fees and lockups.",
  },
  verification: {
    google: "d-ITJKK8Npeyc1STsBa5luYhffTLcoOxWRDceOqn0UU",
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("zerocatch-theme");var d=s==="dark"||s==="light"?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.setAttribute("data-theme",d);document.documentElement.style.colorScheme=d;}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4">
            <Link
              href="/"
              className="flex items-baseline gap-1.5 text-[16px] sm:text-[17px] font-bold tracking-tight text-[var(--ink)] hover:opacity-80 transition-opacity whitespace-nowrap"
            >
              <span>ZeroCatch</span>
              <span className="font-mono-num text-[10px] sm:text-[11px] font-medium text-[var(--ink-muted)]">
                CA
              </span>
            </Link>

            <div className="flex items-center gap-3.5 sm:gap-6">
              <nav className="flex items-center gap-4 sm:gap-5 text-[13px] font-medium text-[var(--ink-secondary)] whitespace-nowrap">
                <Link href="/" className="hidden sm:inline hover:text-[var(--ink)] transition-colors">
                  Offers
                </Link>
                <Link href="/check" className="hover:text-[var(--ink)] transition-colors">
                  <span className="sm:hidden">Check promo</span>
                  <span className="hidden sm:inline">Check a promo</span>
                </Link>
                <Link href="/#alerts" className="hover:text-[var(--ink)] transition-colors">
                  Alerts
                </Link>
              </nav>
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-20 border-t border-[var(--border)]">
          <div className="mx-auto flex max-w-4xl flex-col gap-2 px-5 py-8 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>ZeroCatch · Independent math, no sponsored rankings.</span>
            <span>Always confirm live terms directly on the provider&apos;s page.</span>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
