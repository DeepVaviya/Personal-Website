"use client";

import { useRef } from "react";
import { useMotion } from "@/hooks/useMotion";
import { gsap, EASE } from "@/lib/motion";

/**
 * "(01) About ———————— 01/05" section index row.
 * The rule draws while the label ticks in — invented, shared by every section.
 */
export default function SectionLabel({
  index,
  title,
  aside,
  className = "",
}: {
  index: string;
  title: string;
  aside?: string;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);

  useMotion(root, ({ reduce }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 90%", once: true } });
    tl.fromTo(q(".sl-rule"), { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: EASE.out })
      .fromTo(q(".sl-text"), { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: EASE.out, stagger: 0.06 }, 0.1);
  });

  return (
    <div ref={root} className={className}>
      <div className="eyebrow flex items-end justify-between gap-6 pb-3">
        <span className="mask">
          <span className="sl-text mask-inner">
            ({index}) {title}
          </span>
        </span>
        {aside ? (
          <span className="mask">
            <span className="sl-text mask-inner">{aside}</span>
          </span>
        ) : null}
      </div>
      <div className="sl-rule rule" />
    </div>
  );
}
