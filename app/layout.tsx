import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shobai — One world. Different ways to access it.",
  description:
    "Shobai is an adaptive accessibility project in its initial development scaffold.",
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
            <Link href="/settings">Preferences</Link>
          </nav>
        </header>
        <main id="main-content">{children}</main>
        <footer className="site-footer">
          <p>Shobai adapts information to people—not the other way around.</p>
        </footer>
      </body>
    </html>
  );
}
