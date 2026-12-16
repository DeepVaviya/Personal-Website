"use client";

import { useRef, useState, type FormEvent } from "react";
import SectionLabel from "@/components/ui/SectionLabel";
import ArrowIcon from "@/components/ui/ArrowIcon";
import Monogram from "@/components/ui/Monogram";
import MagneticLink from "@/components/ui/MagneticLink";
import { useMotion } from "@/hooks/useMotion";
import { useMagnetic } from "@/hooks/useMagnetic";
import { gsap, ScrollTrigger } from "@/lib/motion";
import { fadeUp } from "@/lib/reveals";
import { person, socials } from "@/lib/data";
import { stage, setAnchor, setMonoGate } from "@/lib/stage";

type Status = "idle" | "sending" | "sent" | "error";

/**
 * CONTACT — the finale.
 *  · The DV monogram from the opening returns: its separated components
 *    reassemble as the section arrives (scrubbed, reversible).
 *  · LET'S BUILD / SOMETHING / EXTRAORDINARY. rises line by line in step.
 *  · Email is a copy button that rolls to "Copied"; fields draw an underline
 *    on focus; the submit button is magnetic.
 *  Form posts to Netlify Forms (registered by /public/__forms.html) — real
 *  loading / success / error states, nothing is faked.
 */
export default function Contact() {
  const root = useRef<HTMLElement>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  useMagnetic(submit, 0.3);

  useMotion(root, ({ reduce }, el) => {
    if (reduce) return;
    const q = gsap.utils.selector(el);
    const title = q(".finale-title")[0];

    // the monogram returns: gate it in and reassemble with scroll
    ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => setMonoGate("finale", self.isActive),
    });
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: el, start: "top 95%", endTrigger: title, end: "center 58%", scrub: true },
    });
    tl.fromTo(stage.finale, { p: 0 }, { p: 1, duration: 1, ease: "power1.inOut" }, 0).fromTo(
      q(".finale-title .line-mask > span"),
      { yPercent: 110 },
      { yPercent: 0, duration: 0.35, stagger: 0.16, ease: "power3.out" },
      0.3,
    );
    fadeUp(q(".contact-fade"), { trigger: q(".contact-grid")[0], stagger: 0.08 });
    return () => {
      setMonoGate("finale", false);
      stage.finale.p = 0;
    };
  });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(person.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${person.email}`;
    }
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus("sending");
    try {
      const body = new URLSearchParams(new FormData(form) as unknown as Record<string, string>).toString();
      const res = await fetch("/__forms.html", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <section ref={root} id="contact" data-theme="pearl" className="layer gutter section">
      <SectionLabel index="06" title="Contact" aside="Open to opportunities" />

      <div className="relative mt-12 flex flex-col gap-10 lg:block">
        <div className="finale-anchor order-first" ref={(n) => setAnchor("finale", n)} aria-hidden="true">
          <Monogram className="mono-fallback" />
        </div>
        <h2 className="finale-title relative" aria-label="Let's build something extraordinary.">
          <span className="line-mask" aria-hidden="true">
            <span>Let&apos;s build</span>
          </span>
          <span className="line-mask" aria-hidden="true">
            <span>
              <em>something</em>
            </span>
          </span>
          <span className="line-mask" aria-hidden="true">
            <span>
              Extraordinary<span className="text-accent">.</span>
            </span>
          </span>
        </h2>
      </div>

      <div className="contact-grid mt-16 grid gap-14 md:mt-24 md:grid-cols-12">
        <div className="space-y-10 md:col-span-5">
          <div className="contact-fade">
            <p className="eyebrow muted mb-3">Email — click to copy</p>
            <button
              type="button"
              onClick={copy}
              className="roll link-underline text-left text-[clamp(1.25rem,2.4vw,2rem)] tracking-[-0.02em]"
              data-rolled={copied || undefined}
              aria-label={copied ? "Email copied to clipboard" : `Copy ${person.email}`}
            >
              <span className="roll-track" aria-hidden="true">
                <span>{person.email}</span>
                <span className="text-accent">Copied to clipboard ✓</span>
              </span>
            </button>
            <span className="sr-only" aria-live="polite">
              {copied ? "Email copied" : ""}
            </span>
          </div>

          <div className="contact-fade">
            <p className="eyebrow muted mb-3">Phone</p>
            <a href={`tel:${person.phone.replace(/\s/g, "")}`} className="link-underline text-lg">
              {person.phone}
            </a>
          </div>

          <div className="contact-fade">
            <p className="eyebrow muted mb-3">Résumé</p>
            <MagneticLink className="btn-pill is-ghost" href={person.resumeUrl} target="_blank" rel="noopener noreferrer" aria-label="Download résumé (PDF, opens in new tab)">
              <span>Download PDF</span>
              <span className="btn-arrow is-straight" aria-hidden="true">
                <ArrowIcon className="rotate-90" />
                <ArrowIcon className="rotate-90" />
              </span>
            </MagneticLink>
          </div>

          <div className="contact-fade">
            <p className="eyebrow muted mb-3">Elsewhere</p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {socials.map((s) => (
                <li key={s.name}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center">
                    <span className="link-underline">{s.name} ↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <form
          name="contact"
          method="POST"
          data-netlify="true"
          netlify-honeypot="bot-field"
          onSubmit={onSubmit}
          className="contact-fade space-y-8 md:col-span-6 md:col-start-7"
          // autofill / password-manager extensions tag forms before React loads
          suppressHydrationWarning
        >
          <input type="hidden" name="form-name" value="contact" suppressHydrationWarning />
          <p className="hidden">
            <label>
              Don&apos;t fill this out: <input name="bot-field" tabIndex={-1} autoComplete="off" suppressHydrationWarning />
            </label>
          </p>

          <div className="grid gap-8 sm:grid-cols-2">
            <label className="field">
              <span className="eyebrow muted">Name</span>
              <input name="name" type="text" required autoComplete="name" suppressHydrationWarning />
              <i aria-hidden="true" />
            </label>
            <label className="field">
              <span className="eyebrow muted">Email</span>
              <input name="email" type="email" required autoComplete="email" suppressHydrationWarning />
              <i aria-hidden="true" />
            </label>
          </div>
          <label className="field">
            <span className="eyebrow muted">Message</span>
            <textarea name="message" rows={3} required suppressHydrationWarning />
            <i aria-hidden="true" />
          </label>

          <div className="flex flex-wrap items-center gap-6">
            <button
              ref={submit}
              type="submit"
              disabled={status === "sending"}
              className="btn-pill group"
            >
              <span>{status === "sending" ? "Sending…" : "Send message"}</span>
              <span className="btn-arrow" aria-hidden="true">
                <ArrowIcon />
                <ArrowIcon />
              </span>
            </button>
            <p className="text-sm muted" role="status" aria-live="polite">
              {status === "sent" && "Thanks — I'll get back to you soon."}
              {status === "error" && (
                <>
                  Couldn&apos;t send right now — email me at{" "}
                  <a className="link-underline" href={`mailto:${person.email}`}>
                    {person.email}
                  </a>
                  .
                </>
              )}
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
