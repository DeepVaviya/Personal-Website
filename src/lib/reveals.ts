"use client";

/**
 * Reusable reveal factories. Call these inside a useMotion() setup so they are
 * scoped + reverted automatically. Every factory is a no-op-friendly tween:
 * under reduced motion simply don't call it and content stays in its natural state.
 */
import { gsap, EASE, DUR, STAGGER } from "@/lib/motion";

type Targets = gsap.TweenTarget;
type Opts = {
  trigger?: Element | string | null;
  start?: string;
  delay?: number;
  stagger?: number;
  duration?: number;
};

const st = (trigger: Opts["trigger"], start = "top 85%") =>
  trigger ? { trigger, start, once: true } : undefined;

/** Masked rise — inner spans travel up out of an overflow-clipped mask. */
export function riseIn(targets: Targets, o: Opts = {}) {
  return gsap.fromTo(
    targets,
    { yPercent: 115, rotate: 2.5 },
    {
      yPercent: 0,
      rotate: 0,
      duration: o.duration ?? DUR.enter,
      ease: EASE.out,
      stagger: o.stagger ?? STAGGER.word,
      delay: o.delay ?? 0,
      scrollTrigger: st(o.trigger, o.start),
    },
  );
}

/** Soft lift + fade for supporting copy. Mirrors the references' 8px / 0.3em moves. */
export function fadeUp(targets: Targets, o: Opts = {}) {
  return gsap.fromTo(
    targets,
    { autoAlpha: 0, y: 18 },
    {
      autoAlpha: 1,
      y: 0,
      duration: o.duration ?? DUR.base,
      ease: EASE.out,
      stagger: o.stagger ?? STAGGER.row,
      delay: o.delay ?? 0,
      scrollTrigger: st(o.trigger, o.start),
    },
  );
}

/** Hairline that draws from the left. */
export function drawLine(targets: Targets, o: Opts = {}) {
  return gsap.fromTo(
    targets,
    { scaleX: 0 },
    {
      scaleX: 1,
      transformOrigin: "0% 50%",
      duration: o.duration ?? 1.4,
      ease: EASE.out,
      stagger: o.stagger ?? STAGGER.row,
      delay: o.delay ?? 0,
      scrollTrigger: st(o.trigger, o.start),
    },
  );
}

/**
 * Line-by-line masked reveal. Words rendered by <SplitWords> are grouped into
 * visual lines by their offsetTop (measured once fonts are ready), then each
 * line rises from its mask as a unit, 90ms after the previous one.
 * Reverses when scrolling back above the trigger.
 */
export function lineReveal(container: Element, ctx: gsap.Context, o: { start?: string; stagger?: number } = {}) {
  const words = Array.from(container.querySelectorAll<HTMLElement>(".mask-inner"));
  gsap.set(words, { yPercent: 115 });
  const build = () =>
    ctx.add(() => {
      const lines: HTMLElement[][] = [];
      let top = -1e9;
      for (const w of words) {
        const t = (w.parentElement as HTMLElement).offsetTop;
        if (Math.abs(t - top) > 6) {
          lines.push([]);
          top = t;
        }
        lines[lines.length - 1].push(w);
      }
      const tl = gsap.timeline({
        scrollTrigger: { trigger: container, start: o.start ?? "top 82%", toggleActions: "play none none reverse" },
      });
      lines.forEach((line, i) =>
        tl.to(line, { yPercent: 0, rotate: 0, duration: 1.1, ease: EASE.out }, i * (o.stagger ?? 0.09)),
      );
    });
  if (document.fonts?.status === "loaded") build();
  else document.fonts.ready.then(build);
}
