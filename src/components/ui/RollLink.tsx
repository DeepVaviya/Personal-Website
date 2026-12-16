import type { AnchorHTMLAttributes, ReactNode } from "react";

/**
 * Text that rolls up to a duplicate on hover (invented micro-interaction).
 * Pure CSS — see `.roll` in globals.css — so it costs nothing at runtime.
 */
export default function RollLink({
  children,
  className = "",
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode }) {
  const label = typeof children === "string" ? children : undefined;
  return (
    <a className={`roll ${className}`} aria-label={rest["aria-label"] ?? label} {...rest}>
      <span className="roll-track" aria-hidden="true">
        <span>{children}</span>
        <span>{children}</span>
      </span>
    </a>
  );
}
