import type { ReactNode } from "react";

/**
 * Native <details> disclosure. Works with keyboard, touch, and screen readers
 * without script, so it also serves as the "?" help pattern instead of
 * hover-only tooltips.
 */
export function Disclosure({
  summary,
  children,
  className,
  defaultOpen = false,
}: {
  summary: ReactNode;
  children: ReactNode;
  className?: string;
  defaultOpen?: boolean;
}) {
  return (
    <details className={`disclosure${className ? ` ${className}` : ""}`} open={defaultOpen}>
      <summary>{summary}</summary>
      <div className="disclosure-body">{children}</div>
    </details>
  );
}
