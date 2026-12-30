import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { SITE_URL } from "@/lib/api";

const plexSans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "CUI Lab Loans: borrow lab equipment at COMSATS", template: "%s | CUI Lab Loans" },
  description:
    "Find Arduino kits, oscilloscopes, Raspberry Pis, FPGA boards and more in COMSATS University Islamabad labs, see how many units are free, and request a loan online.",
  applicationName: "CUI Lab Loans",
  keywords: ["COMSATS", "lab equipment", "equipment loan", "Arduino", "Raspberry Pi", "oscilloscope", "Islamabad"],
  authors: [{ name: "Muhammad Abubakar (FA23-BCS-054)" }],
  openGraph: { type: "website", siteName: "CUI Lab Loans", locale: "en_PK" },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#0f1c2e", width: "device-width", initialScale: 1 };

// Shared layout (Server Component). It reads no cookies or headers, so pages under it can still be
// static (SSG/ISR). The session-aware part of the header is a small Client Component.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <a
          href="#main"
          className="sr-only z-50 rounded bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <Providers>
          <Navbar />
          <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5 py-10 sm:py-14">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
