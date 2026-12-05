"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePreferences } from "@/components/preferences-provider";

const NAV_ITEMS = [
  { href: "/reader", key: "reader" as const },
  { href: "/communication", key: "communication" as const },
  { href: "/settings", key: "preferences" as const },
  { href: "/privacy", key: "privacy" as const },
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { uiLanguage, setUiLanguage, messages } = usePreferences();

  return (
    <>
      <a className="skip-link" href="#main-content">
        {messages.skipToMain}
      </a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="brand" href="/">
            <span className="brand-mark" aria-hidden="true">
              শ
            </span>
            <span>
              Shobai <span lang="bn">(সবাই)</span>
              <span className="visually-hidden"> home</span>
            </span>
          </Link>
          <div className="site-header-controls">
            <nav aria-label="Main navigation">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={active ? "is-active" : undefined}
                  >
                    {messages.nav[item.key]}
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              className="button button-secondary button-small lang-toggle"
              aria-pressed={uiLanguage === "bn"}
              onClick={() =>
                setUiLanguage(uiLanguage === "en" ? "bn" : "en")
              }
            >
              <span>
                {uiLanguage === "en"
                  ? messages.nav.switchToBn
                  : messages.nav.switchToEn}
              </span>
              <span className="visually-hidden">
                {` — ${messages.nav.languageToggleLabel}: ${
                  uiLanguage === "en" ? "Switch to Bangla" : "Switch to English"
                }`}
              </span>
            </button>
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <p>{messages.footer.principle}</p>
          <p className="footer-note">
            {messages.footer.note}{" "}
            <Link href="/privacy">{messages.footer.privacyLink}</Link>.
          </p>
        </div>
      </footer>
    </>
  );
}
