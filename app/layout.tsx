import type { Metadata } from "next";
import Link from "next/link";
import { PreferencesProvider } from "@/components/preferences-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shobai — One world. Different ways to access it.",
  description:
    "Shobai extracts supported text, PDF, and image content into an accessible source-first reader.",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <header className="site-header">
          <Link className="brand" href="/" aria-label="Shobai home">
            Shobai <span lang="bn">(সবাই)</span>
          </Link>
          <nav aria-label="Main navigation">
            <Link href="/reader">Reader</Link>
            <Link href="/communication">Communication</Link>
            <Link href="/settings">Preferences</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </header>
        <PreferencesProvider>
          <main id="main-content" tabIndex={-1}>
            {children}
          </main>
        </PreferencesProvider>
        <footer className="site-footer">
          <p>Shobai adapts information to people—not the other way around.</p>
          <p className="footer-note">
            No accounts. Reader content is processed in memory and is not stored.{" "}
            <Link href="/privacy">Read the privacy notice</Link>.
          </p>
        </footer>
      </body>
    </html>
  );
}
