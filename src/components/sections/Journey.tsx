"use client";

import { useRef } from "react";
import SectionLabel from "@/components/ui/SectionLabel";
import { useMotion } from "@/hooks/useMotion";
import { gsap, EASE } from "@/lib/motion";
import { journey } from "@/lib/data";

/**
 * JOURNEY — a scroll-drawn timeline (ivory chapter).
 *  · The rail fills top→bottom, scrubbed to scroll.
 *  · Each milestone activates as it crosses the reading line (node fills and
 *    pops on the spring curve, copy comes to full strength).
 *  · Entries swing up out of a slight perspective tilt; dates roll in
 *    character by character. Everything is visible without JavaScript.
 */
export default function Journey() {
  const root = useRef<HTMLElement>(null);

  useMotion(root, ({ reduce, desktop }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    const list = q(".jr-list")[0];

    gsap.fromTo(
      q(".journey-title .line-mask > span"),
      { yPercent: 110 },
      { yPercent: 0, duration: 1.2, ease: EASE.out, stagger: 0.08, scrollTrigger: { trigger: q(".journey-title")[0], start: "top 80%", toggleActions: "play none none reverse" } },
    );

    gsap.fromTo(
      q(".jr-rail-fill"),
      { scaleY: 0 },
      { scaleY: 1, ease: "none", scrollTrigger: { trigger: list, start: "top 62%", end: "bottom 62%", scrub: true } },
    );

    q(".jr-item").forEach((item) => {
      gsap.fromTo(
        item.querySelector(".jr-card"),
        { rotationX: desktop ? 16 : 10, rotationY: desktop ? -6 : 0, y: 70, autoAlpha: 0, transformPerspective: 1100, transformOrigin: "0% 100%" },
        { rotationX: 0, rotationY: 0, y: 0, autoAlpha: 1, ease: "power2.out", scrollTrigger: { trigger: item, start: "top 96%", end: "top 66%", scrub: true } },
      );
      gsap.fromTo(
        item.querySelectorAll(".jr-char"),
        { yPercent: 110 },
        { yPercent: 0, duration: 0.8, ease: EASE.out, stagger: 0.022, scrollTrigger: { trigger: item, start: "top 78%", toggleActions: "play none none reverse" } },
      );
      gsap.timeline({
        scrollTrigger: { trigger: item, start: "top 62%", end: "bottom 62%", toggleClass: { targets: item, className: "is-active" } },
      });
    });
  });

  return (
    <section ref={root} id="journey" data-theme="platinum" className="layer gutter section" aria-labelledby="journey-heading">
      <SectionLabel index="04" title="Experience & Education" aside="2015 — Now" />

      <div className="mt-14 grid gap-14 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-[18svh]">
            <h2 id="journey-heading" className="journey-title display text-[clamp(3rem,7vw,6.6rem)]">
              <span className="line-mask">
                <span>The</span>
              </span>
              <span className="line-mask">
                <span>Journey</span>
              </span>
            </h2>
            <p className="mt-6 max-w-xs leading-relaxed muted">
              Work, recognition and education — every milestone so far.
            </p>
          </div>
        </div>

        <ol className="jr-list relative lg:col-span-7 lg:col-start-6">
          <span className="jr-rail" aria-hidden="true">
            <span className="jr-rail-fill" />
          </span>
          {journey.map((item) => (
            <li key={item.title} className="jr-item relative pb-16 pl-10 last:pb-2 md:pb-24 md:pl-14">
              <span className="jr-node" aria-hidden="true" />
              <div className="jr-card">
                <div className="jr-body">
                  <p className="eyebrow flex flex-wrap items-center gap-3">
                    <span aria-label={item.period} className="inline-flex">
                      {item.period.split("").map((ch, k) => (
                        <span key={k} className="mask" aria-hidden="true">
                          <span className="mask-inner jr-char">{ch === " " ? " " : ch}</span>
                        </span>
                      ))}
                    </span>
                    <span className="jr-type">{item.type}</span>
                  </p>
                  <h3 className="jr-title mt-5">{item.title}</h3>
                  <p className="mt-3 text-lg">
                    {item.org}
                    {item.detail ? <span className="muted"> — {item.detail}</span> : null}
                  </p>
                  <ul className="mt-5 max-w-xl space-y-2 muted">
                    {item.points.map((pt) => (
                      <li key={pt} className="flex gap-3">
                        <span className="mt-[0.7em] h-px w-3 shrink-0 bg-current" aria-hidden="true" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
