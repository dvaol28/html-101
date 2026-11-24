import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "HookForge AI — Turn one idea into a week of viral content",
    template: "%s · HookForge AI",
  },
  description:
    "Paste one idea, get an X thread, LinkedIn post, 30-second video script, and newsletter in seconds. Written in your brand voice. Start free, then $9.90/month.",
  openGraph: {
    title: "HookForge AI — One idea. Every platform. 30 seconds.",
    description: "X threads, LinkedIn posts, short-video scripts and newsletters from a single idea. $9.90/month.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#07070B",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable}`}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
