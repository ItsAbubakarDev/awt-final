import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "CUI Lab Equipment Loans", template: "%s · CUI Lab Equipment Loans" },
  description: "Campus Resource Booking Service: borrow lab equipment at COMSATS University Islamabad.",
};

// Shared layout (Server Component). It reads no cookies or headers, so pages under it can still be
// static (SSG/ISR). The session-aware part of the navbar is a small Client Component.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <Providers>
          <Navbar />
          <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
