import type { Metadata } from "next";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import { PreferencesProvider } from "@/components/preferences-provider";
import { SiteShell } from "@/components/site-shell";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-latin",
  display: "swap",
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "600", "700"],
  variable: "--font-bengali",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Shobai — One world. Different ways to access it.",
  description:
    "Shobai extracts supported text, PDF, and image content into an accessible source-first reader.",
  manifest: "/manifest.json",
};

// A per-request CSP nonce must be present in the rendered HTML. Rendering pages
// dynamically lets Next.js attach the nonce it receives from proxy.ts.
export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${notoSansBengali.variable}`}>
      <body>
        <PreferencesProvider>
          <SiteShell>{children}</SiteShell>
        </PreferencesProvider>
      </body>
    </html>
  );
}
