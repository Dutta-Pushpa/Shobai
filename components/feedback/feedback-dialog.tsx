"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FeedbackPanel } from "@/components/feedback/clarity-feedback";
import { usePreferences } from "@/components/preferences-provider";
import { Icon } from "@/components/ui/icons";
import type { FeedbackContext } from "@/lib/validation/feedback";

function surfaceFor(pathname: string): FeedbackContext["surface"] {
  if (pathname.startsWith("/reader")) return "reader";
  if (pathname.startsWith("/communication")) return "communication";
  if (pathname.startsWith("/settings")) return "settings";
  if (pathname.startsWith("/privacy")) return "privacy";
  return "general";
}

/**
 * Site-wide feedback launcher. Opens a non-modal panel so people can keep
 * looking at the page they are commenting on. Escape or Close returns focus
 * to the launcher.
 */
export function FeedbackLauncher({ className }: { className?: string }) {
  const { t } = usePreferences();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.show();
      dialog.querySelector<HTMLElement>("h2, input, button")?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const close = () => {
    setOpen(false);
    launcherRef.current?.focus();
  };

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        className={className ?? "link-button"}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name="feedback" size={18} /> {t("Feedback")}
      </button>
      <dialog
        ref={dialogRef}
        className="feedback-dialog"
        aria-label={t("Help improve Shobai")}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            close();
          }
        }}
        onClose={() => setOpen(false)}
      >
        <button
          type="button"
          className="button button-secondary button-small dialog-close"
          onClick={close}
        >
          <Icon name="close" size={18} /> {t("Close")}
        </button>
        {open ? (
          <FeedbackPanel
            key={pathname}
            context={{ surface: surfaceFor(pathname) }}
            startOpen
            headingLevel={2}
            initialKind="suggestion"
          />
        ) : null}
      </dialog>
    </>
  );
}
