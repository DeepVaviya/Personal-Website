"use client";

import { useRef } from "react";
import LocalTime from "@/components/ui/LocalTime";
import Monogram from "@/components/ui/Monogram";
import ArrowIcon from "@/components/ui/ArrowIcon";
import { useMotion } from "@/hooks/useMotion";
import { gsap, EASE } from "@/lib/motion";
import { person, heroRoles } from "@/lib/data";
import { onIntroDone } from "@/lib/intro";
import { stage, setAnchor } from "@/lib/stage";

const [roleA, ...roleRest] = person.role.split(" ");
const taglineParts = person.tagline.match(/^(.*?)(AI and web)(\.?)$/);

/**
 * HERO — a sticky, two-layer stage (type *behind* and *in front of* the 3D
 * sculpture) driven by one scrubbed GSAP timeline that animates DOM and the
 * monogram's state together:
 *   0–20%   sculpture turns ~25°, DEEP / VAVIYA. drift apart, camera eases in
 *   20–45%  name exits through masks; the mark separates into layers and its
 *           luminous core lights up; "Full-Stack Developer." rises in
 *   45–75%  the camera flies between the layers, studio light rotates;
 *           "I build — interfaces / AI systems / real-time apps / scalable APIs"
 *   75–100% camera pulls back out; layers stay apart, ready to frame the
 *           portrait as About arrives (see About.tsx)
 * Every step is scrubbed, so scrolling back reverses it exactly.
 */
export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useMotion(root, ({ reduce, wide }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    const year = q(".hero-fade");

    // ── opening: supporting copy arrives as the beam passes ─────────────
    const seen = document.documentElement.classList.contains("seen");
    const intro = gsap.fromTo(
      year,
      { autoAlpha: 0, y: 18 },
      { autoAlpha: 1, y: 0, duration: 1.1, ease: EASE.out, stagger: 0.08, delay: seen ? 0.1 : 0.7, paused: true },
    );
    const off = onIntroDone(() => intro.play());

    // ── scroll choreography ─────────────────────────────────────────────
    // GSAP owns the masked lines' start state (CSS only hides them pre-hydration)
    gsap.set(q(".hero-act .line-mask > span"), { y: 0, yPercent: 110 });
    const m = stage.mono;
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: true },
    });
    const drift = wide ? 14 : 7;

    // 0–20%
    tl.to(m, { rot: 0.44, duration: 0.2, ease: "power1.inOut" }, 0)
      .to(m, { dolly: 0.12, duration: 0.2 }, 0)
      .to(q(".hw-deep"), { xPercent: -drift, duration: 0.2 }, 0)
      .to(q(".hw-vaviya"), { xPercent: drift * 0.7, duration: 0.2 }, 0)
      .to(year, { autoAlpha: 0, y: -24, duration: 0.1, stagger: 0.01 }, 0.02)
      // 20–45%: masked exit, separation, core
      .to(q(".hw-deep .hw-in"), { yPercent: -112, duration: 0.12, ease: "power2.in" }, 0.17)
      .to(q(".hw-vaviya .hw-in"), { yPercent: 112, duration: 0.12, ease: "power2.in" }, 0.17)
      .to(m, { explode: 1, duration: 0.25, ease: "power2.inOut" }, 0.2)
      .to(m, { core: 1, duration: 0.24 }, 0.24)
      .to(q(".act-1 .line-mask > span"), { yPercent: 0, duration: 0.1, stagger: 0.03, ease: "power3.out" }, 0.27)
      .to(q(".act-1 .act-fade"), { opacity: 1, duration: 0.06, stagger: 0.02 }, 0.31)
      .to(q(".act-1 .line-mask > span"), { yPercent: -110, duration: 0.07, stagger: 0.02, ease: "power2.in" }, 0.45)
      .to(q(".act-1 .act-fade"), { opacity: 0, duration: 0.05 }, 0.45)
      // 45–75%: fly-through + light
      .to(m, { dolly: 1, duration: 0.27, ease: "power1.inOut" }, 0.45)
      .to(m, { light: 1, duration: 0.3 }, 0.45)
      .to(q(".act-2 .act-lead > span"), { yPercent: 0, duration: 0.06, ease: "power3.out" }, 0.5)
      .to(q(".act-2 .act-fade"), { opacity: 1, duration: 0.06, stagger: 0.03 }, 0.52);

    const roles = q(".act-roles .line-mask > span");
    const slot = 0.075;
    roles.forEach((r, i) => {
      const t = 0.53 + i * slot;
      tl.fromTo(r, { yPercent: 110 }, { yPercent: 0, duration: 0.03, ease: "power3.out", immediateRender: false }, t);
      if (i < roles.length - 1) tl.to(r, { yPercent: -110, duration: 0.03, ease: "power2.in" }, t + slot - 0.02);
    });

    tl.to(q(".act-2 .line-mask > span"), { yPercent: -110, duration: 0.05, stagger: 0.01, ease: "power2.in" }, 0.87)
      .to(q(".act-2 .act-fade"), { opacity: 0, duration: 0.05 }, 0.87)
      // 75–100%: pull back out
      .to(m, { dolly: 0, duration: 0.2, ease: "power1.inOut" }, 0.78)
      .to(m, { explode: 0.72, core: 0.65, duration: 0.2 }, 0.8)
      .set({}, {}, 1);

    return () => {
      off();
      Object.assign(m, { rot: 0, dolly: 0, explode: 0, core: 0, light: 0 });
    };
  });

  return (
    <section ref={root} id="top" className="hero" data-theme="pearl" aria-labelledby="hero-title">
      {/* back layer: behind the 3D sculpture */}
      <div className="hero-back" aria-hidden="true">
        <div className="hero-stage">
          <p className="hw hw-deep">
            <span className="mask">
              <span className="mask-inner hw-in hw-lit">
                {person.firstName}
                <span className="hw-glow">{person.firstName}</span>
              </span>
            </span>
          </p>
        </div>
      </div>

      {/* front layer: in front of the sculpture */}
      <div className="hero-front">
        <div className="hero-stage">
          <h1 id="hero-title" className="sr-only">
            {person.name} — {person.role}
          </h1>

          <div className="hero-anchor" ref={(n) => setAnchor("hero", n)}>
            <Monogram className="mono-fallback" />
          </div>

          <p className="hw hw-vaviya" aria-hidden="true">
            <span className="mask">
              <span className="mask-inner hw-in hw-lit">
                {person.lastName}
                <span className="hw-dot">.</span>
                <span className="hw-glow">{person.lastName}.</span>
              </span>
            </span>
          </p>

          <dl className="hero-side hero-fade eyebrow">
            <dt className="muted">Based</dt>
            <dd>{person.location}</dd>
            <dt className="muted">Local</dt>
            <dd>
              <LocalTime timeZone={person.timeZone} /> IST
            </dd>
            <dt className="muted">Coord.</dt>
            <dd>19.08° N, 72.88° E</dd>
            <dt className="muted">Status</dt>
            <dd>
              <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-accent align-middle" />
              Open to opportunities
            </dd>
          </dl>

          <div className="hero-meta">
            <div className="hero-fade eyebrow flex items-center justify-between gap-4">
              <span>
                <span className="muted">(Portfolio — {new Date().getFullYear()})</span> {person.role}
              </span>
              <a
                href={person.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="link-underline inline-flex min-h-[44px] items-center lg:hidden"
              >
                Résumé ↗
              </a>
            </div>
            <p className="hero-fade hero-tagline">
              {taglineParts ? (
                <>
                  {taglineParts[1]}
                  <em>{taglineParts[2]}</em>
                  {taglineParts[3]}
                </>
              ) : (
                person.tagline
              )}
            </p>
            <p className="sr-only">I build {heroRoles.join(", ")}.</p>
            <span className="hero-fade hero-cue eyebrow muted lg:!hidden">
              <i aria-hidden="true" /> Scroll to explore
            </span>
          </div>

          <div className="hero-corner hero-fade eyebrow">
            <span className="hero-cue muted">
              <i aria-hidden="true" /> Scroll to explore
            </span>
            <a href={person.resumeUrl} target="_blank" rel="noopener noreferrer" className="btn-pill is-ghost">
              <span>Résumé</span>
              <span className="btn-arrow is-straight" aria-hidden="true">
                <ArrowIcon className="-rotate-45" />
                <ArrowIcon className="-rotate-45" />
              </span>
            </a>
          </div>

          {/* scroll acts (decorative duplicates of real copy, hidden from AT) */}
          <div className="hero-act act-1" aria-hidden="true">
            <p className="act-fade eyebrow muted">(01) — Role</p>
            <p className="act-big mt-3">
              <span className="line-mask">
                <span>{roleA}</span>
              </span>
              <span className="line-mask">
                <span>
                  {roleRest.join(" ")}
                  <em>.</em>
                </span>
              </span>
            </p>
            <p className="act-fade mt-5 max-w-sm text-sm leading-relaxed muted">
              Computer Engineering student based in {person.location}.
            </p>
          </div>

          <div className="hero-act act-2" aria-hidden="true">
            <p className="act-fade eyebrow muted">(02) — Focus</p>
            <div className="act-big mt-3">
              <span className="line-mask act-lead">
                <span>I build</span>
              </span>
              <ul className="act-roles">
                {heroRoles.map((r) => (
                  <li key={r}>
                    <span className="line-mask">
                      <span>
                        <em>{r}</em>
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="act-fade mt-5 max-w-sm text-sm leading-relaxed muted">{person.tagline}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
