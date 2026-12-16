"use client";

import { useRef } from "react";
import SectionLabel from "@/components/ui/SectionLabel";
import ArrowIcon from "@/components/ui/ArrowIcon";
import MagneticLink from "@/components/ui/MagneticLink";
import { useMotion } from "@/hooks/useMotion";
import { gsap, ScrollTrigger, EASE } from "@/lib/motion";
import { scrollToTarget, getLenis } from "@/lib/scroll";
import { projects } from "@/lib/data";
import { stage, setAnchor, glWanted } from "@/lib/stage";

const pad = (n: number) => String(n).padStart(2, "0");
const domain = (u: string) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");

/**
 * SELECTED WORK — the showcase.
 *
 * Wide screens: project chapters scroll normally on the left while a sticky
 * stage on the right holds the 3D laptop. It rises from a dramatic side angle
 * and opens as the section arrives; between chapters the laptop dips and
 * turns, the screen wipes to the next real screenshot, and the light, colour
 * and props change to that project's environment.
 *
 * Phones / portrait tablets: a sticky stage (laptop on top, project details
 * swapping underneath) with its own camera framing and shorter distances.
 *
 * Without WebGL / with reduced motion: a plain, fully readable list with the
 * real screenshots (pointer tilt on fine pointers).
 *
 * Every project's links are ordinary, always-present anchors; the index lets
 * visitors jump straight to any project.
 */
export default function Work() {
  const root = useRef<HTMLElement>(null);
  const jump = useRef<(i: number) => void>((i) => scrollToTarget(`#project-${i + 1}`));

  useMotion(root, ({ reduce, wide, fine }, el) => {
    const q = gsap.utils.selector(el);
    const items = q(".work-item") as HTMLElement[];
    const n = items.length;
    const gl = glWanted() && !reduce;

    // fine-pointer tilt for the inline screenshots (fallback presentation)
    const tilts: (() => void)[] = [];
    if (fine && !reduce) {
      (q(".work-shot") as HTMLElement[]).forEach((shot) => {
        const rx = gsap.quickTo(shot, "rotationX", { duration: 0.8, ease: "expo" });
        const ry = gsap.quickTo(shot, "rotationY", { duration: 0.8, ease: "expo" });
        gsap.set(shot, { transformPerspective: 1200 });
        const move = (e: PointerEvent) => {
          const r = shot.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 10);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
        };
        const leave = () => {
          rx(0);
          ry(0);
        };
        shot.addEventListener("pointermove", move);
        shot.addEventListener("pointerleave", leave);
        tilts.push(() => {
          shot.removeEventListener("pointermove", move);
          shot.removeEventListener("pointerleave", leave);
        });
      });
    }

    if (reduce) return () => tilts.forEach((f) => f());

    // heading
    gsap.fromTo(
      q(".work-head .line-mask > span"),
      { yPercent: 110 },
      { yPercent: 0, duration: 1.2, ease: EASE.out, stagger: 0.08, scrollTrigger: { trigger: q(".work-head")[0], start: "top 80%", toggleActions: "play none none reverse" } },
    );

    if (!gl) {
      items.forEach((it) =>
        gsap.fromTo(
          it.querySelectorAll(".wi-rise"),
          { autoAlpha: 0, y: 40 },
          { autoAlpha: 1, y: 0, duration: 1, ease: EASE.out, stagger: 0.06, scrollTrigger: { trigger: it, start: "top 80%", toggleActions: "play none none reverse" } },
        ),
      );
      return () => tilts.forEach((f) => f());
    }

    const body = q(".work-body")[0];
    const w = stage.work;

    // stream the first screenshots a little before they're needed
    ScrollTrigger.create({ trigger: el, start: "top 300%", once: true, onEnter: () => (w.prefetch = true) });
    // render the work scene only around this section
    ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => (stage.vis.work = self.isActive ? 1 : 0),
    });
    // laptop rises, turns from the side and opens
    gsap.fromTo(w, { open: 0 }, { open: 1, ease: "none", scrollTrigger: { trigger: body, start: "top 95%", end: wide ? "top 5%" : "top top", scrub: true } });

    // project position
    let active = -1;
    const counter = q(".work-num .odo-strip") as HTMLElement[];
    const setActive = (i: number, dir: number) => {
      if (i === active) return;
      const prev = active;
      active = i;
      items.forEach((it, k) => it.classList.toggle("is-active", k === i));
      q(".work-index button").forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
      const digits = pad(i + 1).split("");
      counter.forEach((s, k) => gsap.to(s, { y: 0, yPercent: -(10 + Number(digits[k])) * 5, duration: 0.9, ease: EASE.out }));
      if (!wide && prev !== -1) {
        gsap.fromTo(
          items[i].querySelectorAll(".wi-rise"),
          { autoAlpha: 0, y: 34 * dir },
          { autoAlpha: 1, y: 0, duration: 0.75, ease: EASE.out, stagger: 0.05, overwrite: true },
        );
      }
    };

    const posST = wide
      ? ScrollTrigger.create({
          trigger: q(".work-items")[0],
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => {
            w.pos = self.progress * (n - 1);
            w.velocity = self.getVelocity() / 40;
            setActive(Math.round(w.pos), self.direction);
          },
        })
      : ScrollTrigger.create({
          trigger: body,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => {
            w.pos = Math.min(n - 1, Math.max(0, (self.progress * 1.12 - 0.06) * (n - 1)));
            w.velocity = self.getVelocity() / 40;
            setActive(Math.round(w.pos), self.direction);
          },
        });
    setActive(0, 1);

    jump.current = (i: number) => {
      if (wide) return scrollToTarget(items[i]);
      const p = (i / (n - 1) + 0.06) / 1.12;
      const y = posST.start + p * (posST.end - posST.start);
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(y, { duration: 1.2 });
      else window.scrollTo({ top: y });
    };

    // wide: each chapter's copy rises as it reaches the middle
    if (wide) {
      items.forEach((it) =>
        gsap.fromTo(
          it.querySelectorAll(".wi-rise"),
          { autoAlpha: 0, y: 50 },
          { autoAlpha: 1, y: 0, duration: 1, ease: EASE.out, stagger: 0.06, scrollTrigger: { trigger: it, start: "top 62%", toggleActions: "play none none reverse" } },
        ),
      );
    }

    return () => {
      tilts.forEach((f) => f());
      stage.vis.work = 0;
      w.open = 0;
      w.pos = 0;
      jump.current = (i) => scrollToTarget(`#project-${i + 1}`);
    };
  });

  return (
    <section ref={root} id="work" data-theme="work" className="layer" aria-labelledby="work-title">
      <div className="work-head gutter section !pb-16 md:!pb-24">
        <SectionLabel index="02" title="Selected Work" aside={`${pad(projects.length)} Projects`} />
        <div className="mt-12 flex flex-wrap items-end justify-between gap-8">
          <h2 id="work-title" className="display text-[clamp(3.4rem,12vw,12rem)]">
            <span className="line-mask">
              <span>Selected</span>
            </span>
            <span className="line-mask">
              <span>
                Work<span className="text-accent">.</span>
              </span>
            </span>
          </h2>
          <p className="max-w-xs text-sm leading-relaxed muted">
            {pad(projects.length)} products — from AI health monitoring to business systems. Scroll through, or jump
            straight to one.
          </p>
        </div>
      </div>

      <div className="work-body gutter" style={{ ["--n" as string]: projects.length }}>
        <div className="work-stage" aria-hidden="false">
          <div className="work-device" ref={(n) => setAnchor("device", n)} />
          <div className="work-num-wrap absolute left-0 top-[12svh] hidden lg:block" aria-hidden="true">
            <span className="work-num">
              <span className="odo">
                {[0, 1].map((k) => (
                  <span key={k} className="odo-col">
                    <span className="odo-strip" style={{ ["--d" as string]: 10 + Number(pad(1)[k]) }}>
                      {"01234567890123456789".split("").map((d, j) => (
                        <span key={j}>{d}</span>
                      ))}
                    </span>
                  </span>
                ))}
              </span>
            </span>
            <span className="eyebrow muted ml-2 align-top">/ {pad(projects.length)}</span>
          </div>
          <nav className="work-index" aria-label="Jump to a project">
            <ol className="grid grid-cols-5 gap-2 sm:gap-4">
              {projects.map((p, i) => (
                <li key={p.title}>
                  <button
                    type="button"
                    className="eyebrow muted w-full text-left transition-colors duration-300 hover:text-[var(--fg)]"
                    aria-current={i === 0}
                    onClick={() => jump.current(i)}
                    aria-label={`Project ${i + 1}: ${p.title}`}
                  >
                    <span className="wi-bar mb-2" />
                    <span>{pad(i + 1)}</span>
                    <span className="ml-2 hidden xl:inline">{p.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        <ol className="work-items">
          {projects.map((p, i) => (
            <li key={p.title} id={`project-${i + 1}`} className={`work-item py-14 lg:py-0 ${i === 0 ? "is-active" : ""}`}>
              <article aria-labelledby={`project-${i + 1}-title`}>
                <p className="wi-rise eyebrow flex items-center gap-4">
                  <span>
                    {pad(i + 1)} / {pad(projects.length)}
                  </span>
                  <span className="h-px w-8 bg-current opacity-40" />
                  <span className="muted">{p.kind}</span>
                </p>
                <h3 id={`project-${i + 1}-title`} className="wi-rise work-title mt-5">
                  {p.title}
                </h3>
                <p className="wi-rise work-desc mt-6 max-w-md leading-relaxed muted">{p.description}</p>
                <ul className="wi-rise work-tech eyebrow mt-6 flex flex-wrap" aria-label="Technologies">
                  {p.tech.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <div className="wi-rise work-links mt-8 flex flex-wrap items-center gap-x-6 gap-y-1">
                  {p.liveUrl ? (
                    <MagneticLink className="btn-pill" href={p.liveUrl} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${p.title} live site (opens in new tab)`}>
                      <span>Visit live</span>
                      <span className="btn-arrow is-straight" aria-hidden="true">
                        <ArrowIcon className="-rotate-45" />
                        <ArrowIcon className="-rotate-45" />
                      </span>
                    </MagneticLink>
                  ) : null}
                  <a
                    className={p.liveUrl ? "eyebrow inline-flex min-h-[44px] items-center" : "btn-pill"}
                    href={p.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${p.title} source code on GitHub (opens in new tab)`}
                  >
                    <span className={p.liveUrl ? "link-underline" : ""}>Source code ↗</span>
                  </a>
                  {p.liveUrl ? <span className="eyebrow muted hidden sm:inline">{domain(p.liveUrl)}</span> : null}
                </div>
                <figure className="work-shot wi-rise mt-10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.screen.small}
                    srcSet={`${p.screen.small} 960w, ${p.screen.src} 1600w`}
                    sizes="(min-width: 1024px) 40vw, 92vw"
                    width={p.screen.width}
                    height={p.screen.height}
                    alt={`${p.title} — screenshot`}
                    loading="lazy"
                    decoding="async"
                  />
                </figure>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
