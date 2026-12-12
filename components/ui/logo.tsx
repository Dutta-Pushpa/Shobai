import Image from "next/image";

/**
 * The Shobai mark, cropped from the supplied brand artwork and kept in sync
 * with the app icons and manifest. Decorative by default: the brand name next
 * to it carries the accessible label.
 */
export function Logo({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <Image
      src="/brand/shobai-mark-128.png"
      alt=""
      width={size}
      height={size}
      className={className ? `logo ${className}` : "logo"}
      aria-hidden="true"
      loading="eager"
      unoptimized
    />
  );
}
