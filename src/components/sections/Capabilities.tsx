"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import SectionLabel from "@/components/ui/SectionLabel";
import { useMotion } from "@/hooks/useMotion";
import { gsap, ScrollTrigger, EASE } from "@/lib/motion";
import { getLenis } from "@/lib/scroll";
import { capabilities } from "@/lib/data";
import { stage, setAnchor, glWanted } from "@/lib/stage";

const ACCENTS = ["#315bff", "#c9e5ff", "#7f9bff", "#b8bec7"];

/**
 * CAPABILITIES — a layered core.
 * The 3D stack has one plate per capability group (same order as the list).
 * Scrolling through the sticky stage separates the plates, turns the stack
 * and focuses each group in turn; the HTML list is the readable side of the
 * same idea (every technology is plain text). Groups can be chosen by click,
 * tap or arrow keys, which scrolls to that group's position.
 */
export default function Capabilities() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const go = useRef<(k: number) => void>((k) => setActive(k));

  useMotion(root, ({ reduce }, el) => {
    const q = gsap.utils.selector(el);
    if (reduce) return;

    gsap.fromTo(
      q(".caps-title .line-mask > span"),
      { yPercent: 110 },
      { yPercent: 0, duration: 1.2, ease: EASE.out, stagger: 0.08, scrollTrigger: { trigger: el, start: "top 70%", toggleActions: "play none none reverse" } },
    );

    if (!glWanted()) {
      gsap.fromTo(
        q(".caps-group"),
        { autoAlpha: 0, y: 30 },
        { autoAlpha: 1, y: 0, duration: 1, ease: EASE.out, stagger: 0.08, scrollTrigger: { trigger: q(".caps-list")[0], start: "top 80%", toggleActions: "play none none reverse" } },
      );
      return;
    }

    const n = capabilities.length;
    ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => (stage.vis.caps = self.isActive ? 1 : 0),
    });
    let current = 0;
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        const p = self.progress;
        const f = Math.min(n - 1, Math.max(0, ((p - 0.1) / 0.8) * n - 0.5));
        stage.caps.p = p;
        stage.caps.focus = f;
        const k = Math.round(f);
        if (k !== current) {
          current = k;
          setActive(k);
        }
      },
    });
    // list entrance
    gsap.fromTo(
      q(".caps-group"),
      { autoAlpha: 0, x: 40 },
      { autoAlpha: 1, x: 0, duration: 1, ease: EASE.out, stagger: 0.07, scrollTrigger: { trigger: el, start: "top 40%", toggleActions: "play none none reverse" } },
    );

    go.current = (k: number) => {
      const p = 0.1 + ((k + 0.5) / n) * 0.8;
      const y = st.start + p * (st.end - st.start);
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(y, { duration: 1.1 });
      else window.scrollTo({ top: y, behavior: "auto" });
      setActive(k);
    };
    return () => {
      stage.vis.caps = 0;
      go.current = (k) => setActive(k);
    };
  });

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, k: number) => {
    const n = capabilities.length;
    let next = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (k + 1) % n;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (k - 1 + n) % n;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    root.current?.querySelectorAll<HTMLButtonElement>(".caps-btn")[next]?.focus();
    go.current(next);
  };

  return (
    <section ref={root} id="capabilities" data-theme="midnight" className="caps layer" aria-labelledby="caps-heading">
      <div className="caps-sticky">
        <div className="gutter grid h-full gap-x-8 pt-24 pb-8 lg:grid-cols-12 lg:items-center lg:pt-0 lg:pb-0 [html:not(.gl-on)_&]:section [html:not(.gl-on)_&]:h-auto">
          <div className="caps-core lg:col-span-6 lg:!h-[78svh] lg:!w-full" ref={(n) => setAnchor("core", n)} aria-hidden="true" />

          <div className="lg:col-span-6">
            <SectionLabel index="05" title="Capabilities" aside="Layer by layer" />
            <h2 id="caps-heading" className="caps-title display mt-6 text-[clamp(2.4rem,5vw,5rem)] lg:mt-8">
              <span className="line-mask">
                <span>Built in</span>
              </span>
              <span className="line-mask">
                <span>layers</span>
              </span>
            </h2>

            <ul className="caps-list mt-6 lg:mt-10">
              {capabilities.map((c, k) => (
                <li
                  key={c.group}
                  className={`caps-group border-t border-current/10 py-3 lg:py-4 ${active === k ? "is-active" : ""}`}
                  style={{ ["--dot" as string]: ACCENTS[k % ACCENTS.length] }}
                >
                  <h3>
                    <button
                      type="button"
                      className="caps-btn flex items-center gap-4"
                      aria-pressed={active === k}
                      onClick={() => go.current(k)}
                      onKeyDown={(e) => onKey(e, k)}
                    >
                      <span className="eyebrow muted w-6">{String(k + 1).padStart(2, "0")}</span>
                      <span className="caps-dot" aria-hidden="true" />
                      <span className="caps-name">{c.group}</span>
                    </button>
                  </h3>
                  <ul className="caps-items muted mt-2 flex flex-wrap gap-x-4 gap-y-1 pl-10 font-mono text-[12px] uppercase tracking-[0.1em]">
                    {c.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
