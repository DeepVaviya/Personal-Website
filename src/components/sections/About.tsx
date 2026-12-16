"use client";

import { useRef } from "react";
import SplitWords from "@/components/ui/SplitWords";
import SectionLabel from "@/components/ui/SectionLabel";
import { useMotion } from "@/hooks/useMotion";
import { gsap, ScrollTrigger } from "@/lib/motion";
import { fadeUp, drawLine, lineReveal } from "@/lib/reveals";
import { person } from "@/lib/data";
import { stage, setAnchor, setMonoGate } from "@/lib/stage";

const facts = [
  { k: "Based in", v: person.location },
  { k: "Studying", v: "B.Tech, Computer Engineering" },
  { k: "Previously", v: "SDE Intern, BZTech Pvt. Ltd." },
  { k: "Focus", v: "Full-stack · AI-powered products" },
];

/**
 * ABOUT — the warm chapter.
 *  · As it arrives, the page turns ivory and the separated monogram layers
 *    glide aside to frame the portrait (hero 70–100%, scrubbed).
 *  · The portrait opens through an aperture: a rounded iris widens to the
 *    full frame while two shutters part and the image settles from 1.3×.
 *  · The statement reveals line by line; the portrait column is sticky on
 *    wide screens, so text, photo and the 3D frame move at different depths.
 */
export default function About() {
  const root = useRef<HTMLElement>(null);

  useMotion(root, ({ reduce }, el, ctx) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    const m = stage.mono;
    const frame = q(".portrait-frame")[0];

    // hand-off from the hero: components move aside to frame the portrait
    gsap.to(m, {
      frame: 1,
      ease: "none",
      scrollTrigger: { trigger: el, start: "top bottom", end: "top 18%", scrub: true },
    });
    // …and clear out as the chapter ends
    gsap.to(m, {
      leave: 1,
      ease: "none",
      scrollTrigger: { trigger: el, start: "bottom 95%", end: "bottom 35%", scrub: true },
    });
    ScrollTrigger.create({
      trigger: el,
      start: "bottom top",
      onEnter: () => setMonoGate("hero", false),
      onLeaveBack: () => setMonoGate("hero", true),
    });

    // aperture
    gsap
      .timeline({ scrollTrigger: { trigger: frame, start: "top 92%", end: "top 25%", scrub: true } })
      .fromTo(q(".aperture"), { clipPath: "inset(42% 38% 42% 38% round 999px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "power2.inOut" }, 0)
      .fromTo(q(".aperture img"), { scale: 1.3 }, { scale: 1, ease: "power2.out" }, 0)
      .fromTo(q(".shutter.top"), { yPercent: 0 }, { yPercent: -101, ease: "power2.inOut" }, 0.15)
      .fromTo(q(".shutter.bottom"), { yPercent: 0 }, { yPercent: 101, ease: "power2.inOut" }, 0.15)
      .fromTo(q(".portrait-tick"), { scale: 0.2, autoAlpha: 0 }, { scale: 1, autoAlpha: 0.6, stagger: 0.05 }, 0.3);

    // depth: the photo drifts slower than the page inside its frame
    gsap.fromTo(
      q(".aperture img"),
      { yPercent: -4 },
      { yPercent: 4, ease: "none", scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true } },
    );

    lineReveal(q(".about-statement")[0], ctx, { start: "top 80%" });
    drawLine(q(".fact-rule"), { trigger: q(".facts")[0] });
    fadeUp(q(".fact"), { trigger: q(".facts")[0], stagger: 0.07 });
    fadeUp(q(".about-copy"), { trigger: q(".about-copy")[0] });

    return () => {
      m.frame = 0;
      m.leave = 0;
    };
  });

  return (
    <section ref={root} id="about" data-theme="ivory" className="layer gutter section">
      <SectionLabel index="01" title="About" aside={person.location} />

      <div className="mt-14 grid gap-y-16 lg:mt-20 lg:grid-cols-12 lg:gap-x-8">
        <figure className="mx-auto w-[min(66vw,22rem)] lg:col-span-4 lg:mx-0 lg:w-full lg:max-w-[24rem] lg:self-start lg:sticky lg:top-[16svh]">
          <div className="portrait-frame" ref={(n) => setAnchor("portrait", n)}>
            <div className="aperture">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={person.photoWebp}
                alt={`Portrait of ${person.name}`}
                width={person.photoSize.width}
                height={person.photoSize.height}
                loading="lazy"
                decoding="async"
              />
              <span className="shutter top" aria-hidden="true" />
              <span className="shutter bottom" aria-hidden="true" />
            </div>
            <span className="portrait-tick tl" aria-hidden="true" />
            <span className="portrait-tick tr" aria-hidden="true" />
            <span className="portrait-tick bl" aria-hidden="true" />
            <span className="portrait-tick br" aria-hidden="true" />
          </div>
          <figcaption className="eyebrow muted mt-5 flex justify-between">
            <span>{person.name}</span>
            <span>{person.location}</span>
          </figcaption>
        </figure>

        <div className="lg:col-span-7 lg:col-start-6">
          <SplitWords as="p" text={person.statement} className="about-statement" />
          <p className="about-copy mt-12 max-w-xl text-lg leading-relaxed sm:text-xl">{person.about}</p>

          <dl className="facts mt-14 max-w-2xl">
            {facts.map((f) => (
              <div key={f.k} className="relative">
                <div className="fact-rule rule" />
                <div className="fact grid grid-cols-[7.5rem_1fr] gap-4 py-4 text-sm sm:grid-cols-[10rem_1fr]">
                  <dt className="eyebrow muted pt-0.5">{f.k}</dt>
                  <dd>{f.v}</dd>
                </div>
              </div>
            ))}
            <div className="fact-rule rule" />
          </dl>
        </div>
      </div>
    </section>
  );
}
