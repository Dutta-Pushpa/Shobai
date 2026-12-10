/**
 * The Shobai logo, kept in sync with app/icon.svg (the favicon). Inline SVG so
 * it inherits no network cost and stays sharp at every size. Decorative by
 * default: the brand name next to it carries the accessible label.
 */
export function Logo({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={className ? `logo ${className}` : "logo"}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="14" fill="#2447a8" />
      <path
        d="M18 40c0-10 8-18 18-18h10v10H36a8 8 0 0 0 0 16h10v10H36c-10 0-18-8-18-18Z"
        fill="#ffffff"
      />
      <circle className="logo-dot" cx="46" cy="22" r="6" fill="#0aa39b" />
    </svg>
  );
}
