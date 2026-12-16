"use client";

import { useRef, type AnchorHTMLAttributes, type ReactNode } from "react";
import { useMagnetic } from "@/hooks/useMagnetic";

/** Anchor that leans toward a fine pointer and springs back (no-op on touch). */
export default function MagneticLink({
  children,
  strength = 0.3,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useMagnetic(ref, strength);
  return (
    <a ref={ref} {...rest}>
      {children}
    </a>
  );
}
