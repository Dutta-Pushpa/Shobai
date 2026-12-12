"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FeedbackLauncher } from "@/components/feedback/feedback-dialog";
import { usePreferences } from "@/components/preferences-provider";
import { Icon, type IconName } from "@/components/ui/icons";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const NAV_ITEMS: Array<{
  href: string;
  key:
    | "reader"
    | "voice"
    | "captions"
    | "signs"
    | "communication"
    | "preferences"
    | "privacy";
  icon: IconName;
}> = [
  { href: "/reader", key: "reader", icon: "reader" },
  { href: "/voice", key: "voice", icon: "mic" },
  { href: "/captions", key: "captions", icon: "text" },
  { href: "/signs", key: "signs", icon: "cards" },
  { href: "/communication", key: "communication", icon: "chat" },
  { href: "/settings", key: "preferences", icon: "settings" },
  { href: "/privacy", key: "privacy", icon: "privacy" },
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { uiLanguage, setUiLanguage, messages, t } = usePreferences();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);

  // Close the mobile menu whenever the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;
    navRef.current?.querySelector<HTMLElement>("a")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <>
      <a className="skip-link" href="#main-content">
        {messages.skipToMain}
      </a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link className="brand" href="/">
            <Logo className="brand-mark" size={34} />
            <span>
              Shobai <span lang="bn">(সবাই)</span>
              <span className="visually-hidden"> home</span>
            </span>
          </Link>
          <div className="site-header-controls">
            <ThemeToggle />
            <button
              type="button"
              className="button button-secondary button-small lang-toggle"
              aria-pressed={uiLanguage === "bn"}
              onClick={() => setUiLanguage(uiLanguage === "en" ? "bn" : "en")}
            >
              <span>
                {uiLanguage === "en" ? messages.nav.switchToBn : messages.nav.switchToEn}
              </span>
              <span className="visually-hidden">
                {` — ${messages.nav.languageToggleLabel}: ${
                  uiLanguage === "en" ? "Switch to Bangla" : "Switch to English"
                }`}
              </span>
            </button>
            <button
              ref={menuButtonRef}
              type="button"
              className="button button-secondary button-small menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="main-nav"
              onClick={() => setMenuOpen((value) => !value)}
            >
              <Icon name={menuOpen ? "close" : "menu"} size={18} />
              <span>{menuOpen ? t("Close") : t("Menu")}</span>
            </button>
          </div>
          <nav
            id="main-nav"
            ref={navRef}
            aria-label={t("Main navigation")}
            className={`main-nav${menuOpen ? " is-open" : ""}`}
          >
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={active ? "is-active" : undefined}
                >
                  <Icon name={item.icon} size={18} />
                  <span>{messages.nav[item.key]}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <p className="footer-brand">
            <Logo size={24} /> {messages.footer.principle}
          </p>
          <p className="footer-note">
            {messages.footer.note}{" "}
            <Link href="/privacy">{messages.footer.privacyLink}</Link>.
          </p>
          <FeedbackLauncher className="button button-secondary button-small" />
        </div>
      </footer>
    </>
  );
}
