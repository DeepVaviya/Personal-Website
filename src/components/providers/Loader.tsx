"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/motion";
import { finishIntro, registerSkip } from "@/lib/intro";
import { stage, onGLStatus } from "@/lib/stage";

/**
 * Opening sequence director — no loading screen, no fake percentage.
 *
 *  · First paint: pearl page, the name already painted in titanium silver.
 *  · A thin beam of light sweeps across the viewport and "lights" the type.
 *  · As soon as WebGL is ready, metallic fragments fly in and assemble into
 *    the DV monogram while a light blade crosses them and the studio lights
 *    come up (about 1.8s). If 3D is late, the page is already usable.
 *  · Scrolling, keys or touch fast-forward everything; repeat visits in the
 *    session skip the sweep and assemble quickly.
 */
export default function Loader() {
  const beam = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("js"); // drops the pre-hydration guard (sections have set their GSAP start states)
    const motion = html.classList.contains("motion");
    if (!motion) {
      stage.intro.assemble = 1;
      stage.intro.beam = 1;
      finishIntro();
      return;
    }
    const seen = html.classList.contains("seen") || window.scrollY > 40;
    const lit = Array.from(document.querySelectorAll<HTMLElement>(".hw-lit"));
    const glow = Array.from(document.querySelectorAll<HTMLElement>(".hw-glow"));
    const dom = gsap.timeline();
    if (!seen) {
      dom
        .set(beam.current, { opacity: 1 })
        .fromTo(beam.current, { x: "-10vw" }, { x: "112vw", duration: 1.3, ease: "power2.inOut" }, 0)
        .add(
          // touch devices: an opacity cross-fade (compositor only) instead of
          // moving a text-clipped gradient, which repaints the headline every frame
          matchMedia("(pointer: coarse)").matches
            ? gsap.fromTo(
                glow,
                { backgroundPosition: "0% 0", opacity: 0, willChange: "opacity" },
                { opacity: 1, duration: 1.05, ease: "power2.inOut", stagger: 0.14 },
              )
            : gsap.fromTo(
                glow,
                { backgroundPosition: "100% 0" },
                { backgroundPosition: "0% 0", duration: 1.25, ease: "power2.inOut", stagger: 0.14 },
              ),
          0.05,
        )
        .to(beam.current, { opacity: 0, duration: 0.25 }, 1.05);
    }
    dom.add(() => lit.forEach((el) => el.classList.add("is-lit")));
    finishIntro();

    let three: gsap.core.Timeline | null = null;
    const play3D = () => {
      if (three) return;
      three = gsap.timeline();
      if (seen || window.scrollY > 40) {
        stage.intro.beam = 1;
        three.to(stage.intro, { assemble: 1, duration: 1.1, ease: "power3.out" });
      } else {
        three
          .fromTo(stage.intro, { beam: 0 }, { beam: 1, duration: 1.5, ease: "power2.inOut" }, 0)
          .to(stage.intro, { assemble: 1, duration: 1.9, ease: "power2.out" }, 0.05);
      }
    };
    const off = onGLStatus((s) => s === "ready" && play3D());

    const skip = () => {
      dom.timeScale(6);
      three?.timeScale(4);
    };
    const offSkip = registerSkip(skip);
    const opts = { once: true, passive: true } as const;
    window.addEventListener("wheel", skip, opts);
    window.addEventListener("touchmove", skip, opts);
    window.addEventListener("keydown", skip, { once: true });

    try {
      sessionStorage.setItem("dv-intro-seen", "1");
    } catch {}

    return () => {
      off();
      offSkip();
      dom.kill();
      three?.kill();
      window.removeEventListener("wheel", skip);
      window.removeEventListener("touchmove", skip);
      window.removeEventListener("keydown", skip);
    };
  }, []);

  return <div ref={beam} className="intro-beam" aria-hidden="true" />;
}
