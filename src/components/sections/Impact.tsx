"use client";

import { useRef } from "react";
import SectionLabel from "@/components/ui/SectionLabel";
import SplitWords from "@/components/ui/SplitWords";
import Odometer from "@/components/ui/Odometer";
import { useMotion } from "@/hooks/useMotion";
import { gsap, EASE } from "@/lib/motion";
import { riseIn, fadeUp } from "@/lib/reveals";
import { stats, type Stat } from "@/lib/data";

const format = (s: Stat) =>
  `${s.prefix ?? ""}${s.decimals ? s.value.toFixed(s.decimals) : String(Math.round(s.value)).padStart(s.pad ?? 1, "0")}`;

/**
 * IMPACT — the verified numbers, set as large editorial type.
 *  · A hairline draws down the left edge with scroll, connecting the rows;
 *    each node lights as its row reaches the reading line.
 *  · Rows tip up out of depth (rotateX 28° → 0) as they enter.
 *  · Each digit is a rolling column, scrubbed to scroll — it counts up on the
 *    way down and back on the way up.
 */
export default function Impact() {
  const root = useRef<HTMLElement>(null);

  useMotion(root, ({ reduce }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);

    riseIn(q(".impact-title .mask-inner"), { trigger: q(".impact-title")[0] });
    fadeUp(q(".impact-fade"), { trigger: q(".impact-title")[0], delay: 0.2 });

    const list = q(".stat-list")[0];
    gsap.fromTo(
      q(".impact-line line"),
      { strokeDashoffset: 1 },
      { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: list, start: "top 70%", end: "bottom 65%", scrub: true } },
    );

    q(".stat").forEach((row) => {
      const inner = row.querySelector(".stat-inner");
      gsap.fromTo(
        inner,
        { rotationX: 28, y: 90, autoAlpha: 0.12, transformOrigin: "50% 100%" },
        { rotationX: 0, y: 0, autoAlpha: 1, ease: "power2.out", scrollTrigger: { trigger: row, start: "top 98%", end: "top 58%", scrub: true } },
      );
      row.querySelectorAll<HTMLElement>(".odo-strip").forEach((strip, k) => {
        const d = Number(strip.dataset.d);
        gsap.fromTo(
          strip,
          { y: 0, yPercent: 0 },
          {
            yPercent: -(10 + d) * 5,
            ease: "power3.out",
            scrollTrigger: { trigger: row, start: `top ${92 - k * 3}%`, end: `top ${48 - k * 3}%`, scrub: true },
          },
        );
      });
      gsap.fromTo(
        row.querySelectorAll(".stat-fade"),
        { autoAlpha: 0, y: 16 },
        { autoAlpha: 1, y: 0, duration: 0.9, ease: EASE.out, stagger: 0.08, scrollTrigger: { trigger: row, start: "top 70%", toggleActions: "play none none reverse" } },
      );
      gsap.timeline({
        scrollTrigger: { trigger: row, start: "top 62%", end: "bottom 62%", toggleClass: { targets: row, className: "is-active" } },
      });
    });
  });

  return (
    <section ref={root} id="impact" data-theme="pearl" className="layer gutter section" aria-labelledby="impact-heading">
      <SectionLabel index="03" title="Impact" aside="By the numbers" />

      <div className="mt-12 grid gap-8 lg:grid-cols-12">
        <h2 id="impact-heading" className="lg:col-span-7">
          <SplitWords
            text="Proof over promises."
            className="impact-title display block text-[clamp(3rem,8vw,8rem)]"
          />
        </h2>
        <p className="impact-fade max-w-sm self-end leading-relaxed muted lg:col-span-4 lg:col-start-9">
          A national award, products people actually use, and production experience — the short version of what I
          bring to a team.
        </p>
      </div>

      <ol className="stat-list relative mt-20 md:mt-28">
        <svg className="impact-line pointer-events-none absolute left-[5px] top-0 h-full w-[2px] overflow-visible" aria-hidden="true">
          <line x1="1" y1="0" x2="1" y2="100%" stroke="var(--accent)" strokeWidth="1" pathLength={1} strokeDasharray="1" />
        </svg>
        {stats.map((s, i) => (
          <li key={s.label} className="stat relative py-10 md:py-14">
            <span className="stat-node absolute left-0 top-[3.1rem] md:top-[4.1rem]" aria-hidden="true" />
            <div className="stat-inner grid gap-4 pl-8 md:pl-14 lg:grid-cols-12 lg:items-end lg:gap-8">
              <p className="stat-fade eyebrow lg:col-span-3 lg:pb-6">
                <span className="muted">
                  {String(i + 1).padStart(2, "0")} / {String(stats.length).padStart(2, "0")}
                </span>
                <span className="mt-2 block">{s.label}</span>
              </p>
              <p className="stat-num flex items-start leading-none lg:col-span-6">
                <span className="sr-only">
                  {format(s)}
                  {s.suffix ?? ""} — {s.label}
                </span>
                <Odometer value={format(s)} />
                {s.suffix ? <span className="stat-suffix ml-2 mt-[0.08em] text-[0.36em]" aria-hidden="true">{s.suffix}</span> : null}
              </p>
              <p className="stat-fade max-w-xs leading-relaxed muted lg:col-span-3 lg:pb-6">{s.caption}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
