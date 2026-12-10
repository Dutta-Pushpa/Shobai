import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icons";

type Tone = "info" | "success" | "warning" | "error";

/**
 * Static message box. It is not a live region: use `Toast` or a status region
 * for messages that appear after a user action.
 */
export function Notice({
  tone = "info",
  title,
  children,
}: {
  tone?: Tone;
  title?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`notice notice-${tone}`}>
      {title ? (
        <strong className="notice-title">
          <Icon name={tone === "success" ? "check" : "info"} size={18} /> {title}
        </strong>
      ) : null}
      <div>{children}</div>
    </div>
  );
}
