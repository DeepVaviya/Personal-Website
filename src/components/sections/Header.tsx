"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import RollLink from "@/components/ui/RollLink";
import LocalTime from "@/components/ui/LocalTime";
import Monogram from "@/components/ui/Monogram";
import { useMotion } from "@/hooks/useMotion";
import { gsap, ScrollTrigger, EASE } from "@/lib/motion";
import { getLenis, scrollToTarget } from "@/lib/scroll";
import { person, socials } from "@/lib/data";
import { onIntroDone } from "@/lib/intro";

const inline = [
  { href: "#work", label: "Work" },
  { href: "#about", label: "About" },
  { href: "#contact", label: "Contact" },
];
const menuLinks = [
  { href: "#about", label: "About", n: "01" },
  { href: "#work", label: "Work", n: "02" },
  { href: "#impact", label: "Impact", n: "03" },
  { href: "#journey", label: "Journey", n: "04" },
  { href: "#capabilities", label: "Capabilities", n: "05" },
  { href: "#contact", label: "Contact", n: "06" },
];

/**
 * Fixed header (mix-blend-difference, so it reads on pearl and midnight chapters).
 * Hides on scroll-down, returns on scroll-up. A full-screen menu opens with a
 * clip-path wipe and staggered masked links; Escape closes it and focus is
 * returned to the toggle. A thin progress line tracks the whole page.
 */
export default function Header() {
  const root = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const tl = useRef<gsap.core.Timeline | null>(null);

  useMotion(root, ({ reduce }, el) => {
    if (reduce) return;
    const intro = gsap.fromTo(el.children, { yPercent: -120, autoAlpha: 0 }, {
      yPercent: 0,
      autoAlpha: 1,
      duration: 1.2,
      ease: EASE.out,
      delay: 0.35,
      stagger: 0.07,
      paused: true,
    });
    const off = onIntroDone(() => intro.play());

    const hide = gsap.to(el, { yPercent: -130, duration: 0.5, ease: EASE.out, paused: true });
    const setP = gsap.quickSetter(progress.current, "scaleX");
    ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        setP(self.progress);
        if (document.documentElement.dataset.menu === "open") return;
        if (self.scroll() < 120 || self.direction === -1) hide.reverse();
        else hide.play();
      },
    });
    return off;
  });

  // menu choreography
  useEffect(() => {
    const el = menu.current;
    if (!el) return;
    const q = gsap.utils.selector(el);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    tl.current = gsap
      .timeline({ paused: true })
      .set(el, { visibility: "visible" })
      .fromTo(el, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: reduce ? 0.01 : 0.9, ease: "expo.inOut" })
      .fromTo(q(".menu-rise"), { yPercent: 110 }, { yPercent: 0, duration: reduce ? 0.01 : 0.9, ease: EASE.out, stagger: 0.045 }, reduce ? 0 : 0.35)
      .fromTo(q(".menu-fade"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.05 }, reduce ? 0 : 0.55);
    return () => {
      tl.current?.kill();
    };
  }, []);

  const close = useCallback((focusToggle = true) => {
    setOpen(false);
    if (focusToggle) toggle.current?.focus();
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const t = tl.current;
    if (open) {
      html.dataset.menu = "open";
      getLenis()?.stop();
      t?.timeScale(1).play();
      gsap.set(root.current, { yPercent: 0 });
      window.setTimeout(() => menu.current?.querySelector<HTMLElement>("a")?.focus(), 400);
    } else {
      delete html.dataset.menu;
      getLenis()?.start();
      t?.timeScale(1.8).reverse();
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  const go = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    if (open) {
      close(false);
      window.setTimeout(() => scrollToTarget(href), 380);
    } else scrollToTarget(href);
  };

  return (
    <>
      <div ref={progress} className="scroll-progress" aria-hidden="true" />
      <header ref={root} className="site-header">
        <a href="#top" onClick={(e) => go(e, "#top")} className="header-brand" aria-label={`${person.name} — back to top`}>
          <Monogram detailed={false} />
          <span className="hidden leading-tight sm:block">
            {person.name}
            <span className="block opacity-60">{person.role}</span>
          </span>
        </a>

        <p className="header-time">
          {person.location}
          <span className="block opacity-60">
            <LocalTime timeZone={person.timeZone} /> IST
          </span>
        </p>

        <div className="flex items-start gap-6">
          <nav aria-label="Primary" className="header-nav">
            {inline.map((l) => (
              <RollLink key={l.href} href={l.href} onClick={(e) => go(e, l.href)}>
                {l.label}
              </RollLink>
            ))}
            <RollLink href={person.resumeUrl} target="_blank" rel="noopener noreferrer" aria-label="Résumé (PDF, opens in new tab)">
              Résumé ↗
            </RollLink>
          </nav>
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((o) => !o)}
            className="uppercase"
          >
            <span className="roll" data-rolled={open || undefined}>
              <span className="roll-track" aria-hidden="true">
                <span>Menu</span>
                <span>Close</span>
              </span>
            </span>
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <span className="menu-toggle-bars" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div
        id="site-menu"
        ref={menu}
        className="menu"
        data-open={open || undefined}
        aria-hidden={!open}
        inert={!open}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
      >
        <nav aria-label="Sections">
          <ul className="menu-links space-y-1">
            {menuLinks.map((l) => (
              <li key={l.href} className="mask block">
                <a className="menu-rise mask-inner" href={l.href} onClick={(e) => go(e, l.href)}>
                  <small>{l.n}</small>
                  <span className="roll-target transition-colors duration-300">{l.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="grid gap-6 font-mono text-[11px] uppercase tracking-[0.14em] sm:grid-cols-3">
          <div className="menu-fade">
            <p className="muted">Email</p>
            <a className="link-underline mt-2 inline-block normal-case tracking-normal text-base" href={`mailto:${person.email}`}>
              {person.email}
            </a>
          </div>
          <div className="menu-fade">
            <p className="muted">Elsewhere</p>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
              {socials.map((s) => (
                <li key={s.name}>
                  <a className="inline-flex min-h-[44px] items-center" href={s.url} target="_blank" rel="noopener noreferrer">
                    <span className="link-underline">{s.name} ↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="menu-fade sm:text-right">
            <p className="muted">Résumé</p>
            <a className="link-underline mt-2 inline-block" href={person.resumeUrl} target="_blank" rel="noopener noreferrer">
              Download PDF ↗
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
