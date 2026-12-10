import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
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
  // Two weights keep the Bangla font download small; 600 falls back to 700.
  weight: ["400", "700"],
  variable: "--font-bengali",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Shobai — One world. Different ways to access it.",
  description:
    "Shobai extracts supported text, PDF, and image content into an accessible source-first reader.",
  manifest: "/manifest.json",
  applicationName: "Shobai",
  appleWebApp: { capable: true, title: "Shobai", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0e131c" },
  ],
  colorScheme: "light dark",
};

// A per-request CSP nonce must be present in the rendered HTML. Rendering pages
// dynamically lets Next.js attach the nonce it receives from proxy.ts.
export const dynamic = "force-dynamic";

// Apply a stored light/dark choice before the first paint so a dark-preferring
// reader never sees a light flash (and vice versa). Invalid or unavailable
// storage falls back to the system theme via CSS.
const THEME_INIT_SCRIPT = `(function(){try{var raw=localStorage.getItem("shobai.preferences.v1");var theme="system";if(raw){var saved=JSON.parse(raw);if(saved&&(saved.theme==="light"||saved.theme==="dark"||saved.theme==="system")){theme=saved.theme;}}document.documentElement.dataset.theme=theme;}catch(error){/* Storage may be blocked; use the system theme. */}})();`;

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoSansBengali.variable}`}
      suppressHydrationWarning
    >
      <body>
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
        <PreferencesProvider>
          <SiteShell>{children}</SiteShell>
        </PreferencesProvider>
      </body>
    </html>
  );
}
