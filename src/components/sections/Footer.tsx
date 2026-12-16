"use client";

import { useRef } from "react";
import RollLink from "@/components/ui/RollLink";
import ArrowIcon from "@/components/ui/ArrowIcon";
import { useMagnetic } from "@/hooks/useMagnetic";
import { useMotion } from "@/hooks/useMotion";
import { gsap, EASE, lerp } from "@/lib/motion";
import { scrollToTarget } from "@/lib/scroll";
import { person, socials } from "@/lib/data";

/**
 * FOOTER — invented.
 *  · Curtain: the footer content rises from −30% as it is uncovered (scrub).
 *  · Wordmark letters rise from masks when the footer enters.
 *  · Proximity lift: each letter rises toward the pointer with a gaussian
 *    falloff on x, lerped on the ticker — the same "something is watching you"
 *    feel as the reference's eye-tracking logo, without the mascot.
 */
export default function Footer() {
  const root = useRef<HTMLElement>(null);
  const top = useRef<HTMLButtonElement>(null);
  const year = new Date().getFullYear();
  useMagnetic(top, 0.4);

  useMotion(root, ({ reduce, fine }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);

    gsap.fromTo(
      q(".footer-inner"),
      { yPercent: -30 },
      { yPercent: 0, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom bottom", scrub: true } },
    );

    const letters = q(".fw-letter") as HTMLElement[];
    gsap.fromTo(
      letters,
      { yPercent: 110 },
      {
        yPercent: 0,
        duration: 1.4,
        ease: EASE.out,
        stagger: 0.035,
        scrollTrigger: { trigger: q(".wordmark")[0], start: "top 95%", once: true },
      },
    );

    if (!fine) return;

    const mark = q(".wordmark")[0] as HTMLElement;
    const lifts = letters.map(() => 0);
    const setters = letters.map((l) => gsap.quickSetter(l.parentElement, "y", "px"));
    let px = -9999;
    let inside = false;
    let centers: { x: number; w: number }[] = [];

    const measure = () => {
      centers = letters.map((l) => {
        const r = l.getBoundingClientRect();
        return { x: r.left + r.width / 2, w: r.width || 1 };
      });
    };
    const onEnter = () => {
      measure();
      inside = true;
    };
    const onMove = (e: PointerEvent) => {
      px = e.clientX;
      inside = true;
    };
    const onLeave = () => (inside = false);

    const tick = () => {
      if (!inside && lifts.every((v) => Math.abs(v) < 0.05)) return; // idle
      const h = mark.offsetHeight;
      for (let i = 0; i < letters.length; i++) {
        const c = centers[i];
        if (!c) continue;
        const d = (px - c.x) / (c.w * 1.6);
        const target = inside ? -Math.exp(-d * d) * h * 0.14 : 0;
        lifts[i] = lerp(lifts[i], target, 0.12);
        setters[i](lifts[i]);
      }
    };

    mark.addEventListener("pointerenter", onEnter);
    mark.addEventListener("pointermove", onMove);
    mark.addEventListener("pointerleave", onLeave);
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      mark.removeEventListener("pointerenter", onEnter);
      mark.removeEventListener("pointermove", onMove);
      mark.removeEventListener("pointerleave", onLeave);
    };
  });

  return (
    <footer ref={root} data-theme="graphite" className="layer overflow-clip">
      <div className="footer-inner gutter flex min-h-[80svh] flex-col justify-between gap-16 pt-20 pb-[calc(1.5rem+var(--safe-bottom))] sm:pt-28">
        <div className="grid gap-10 sm:grid-cols-3">
          <div>
            <p className="eyebrow muted">Say hello</p>
            <a href={`mailto:${person.email}`} className="link-underline mt-4 inline-block text-lg">
              {person.email}
            </a>
          </div>
          <div>
            <p className="eyebrow muted">Elsewhere</p>
            <ul className="mt-4 space-y-1 font-mono text-[11px] uppercase tracking-[0.12em]">
              {socials.map((s) => (
                <li key={s.name}>
                  <RollLink href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.name}
                  </RollLink>
                </li>
              ))}
            </ul>
          </div>
          <div className="sm:text-right">
            <p className="eyebrow muted">Résumé</p>
            <a
              href={person.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="link-underline mt-4 inline-block text-lg"
            >
              Download PDF ↗
            </a>
          </div>
        </div>

        <div>
          <p className="wordmark select-none whitespace-nowrap" aria-label={person.name}>
            {person.name.split("").map((ch, i) => (
              <span key={i} className="mask" aria-hidden="true">
                <span className={`mask-inner fw-letter ${i > person.firstName.length ? "text-accent" : ""}`}>
                  {ch === " " ? " " : ch}
                </span>
              </span>
            ))}
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-current/15 pt-5 font-mono text-[11px] uppercase tracking-[0.12em] muted">
            <span>
              © {year} {person.name}
            </span>
            <span className="hidden sm:inline">Built with Next.js, Three.js, GSAP &amp; Lenis</span>
            <button ref={top} type="button" onClick={() => scrollToTarget(0)} className="to-top" aria-label="Back to top">
              <span className="btn-arrow is-straight" aria-hidden="true">
                <ArrowIcon className="-rotate-90" />
                <ArrowIcon className="-rotate-90" />
              </span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
