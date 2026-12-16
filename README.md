# Deep Vaviya — Portfolio

Minimal, editorial developer portfolio. Next.js (App Router, static export) · Tailwind CSS v4 · GSAP 3 + ScrollTrigger + CustomEase · Lenis.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # static export → ./out (Netlify-ready, see netlify.toml)
```

## Where things live

| Path | Purpose |
|---|---|
| `src/lib/data.ts` | **All personal content** — edit copy, projects, stats, journey here |
| `src/lib/motion.ts` | Motion tokens: eases (`expo`, `spring`, `glide`), durations, staggers, media queries |
| `src/lib/reveals.ts` | Reusable reveal factories: `riseIn`, `fadeUp`, `drawLine` |
| `src/lib/scroll.ts` | Lenis handle, `scrollToTarget()`, `getScrollVelocity()` |
| `src/hooks/useMotion.ts` | Scoped `gsap.matchMedia()` wrapper — auto-reverts on unmount and re-runs when reduced-motion / breakpoint / pointer type changes |
| `src/hooks/useMagnetic.ts` | Magnetic hover with elastic release |
| `src/components/ui/*` | Primitives: `SplitWords`, `RollingWord`, `Marquee`, `RollLink`, `SectionLabel`, `LocalTime` |
| `src/components/sections/*` | One file per section |

## Motion map

Shared language (taken from the reference files): expo-out `cubic-bezier(0.16,1,0.3,1)` for entrances, a spring `cubic-bezier(0.34,1.56,0.64,1)` for small UI pops, exits roughly 3× faster than entrances, short masked moves.

| Section | Mechanic | Origin |
|---|---|---|
| Loader | Real-progress counter (fonts + images), slide-up hand-off into the hero; shown once per browser session | Invented |
| Hero | Letter mask-rise intro, rolling role word, "split drift" on scroll; name sized by width *and* height so the hero always fits one viewport | Invented |
| About | Scroll-scrubbed word ink-fill, clip-path portrait curtain + parallax | Invented |
| Work | Lerped cursor preview card + spring "View project" pill | **Adapted** (worksection) |
| Work | Sliding image strip between projects, side-flip, velocity lean, masked row reveals | Invented |
| Impact | Pinned panel + progress rail, cards settling from ±6° / +20% Y | **Adapted** (numberstack) |
| Impact | Covered cards recede, count-up numbers | Invented |
| Journey | Grid-rows accordion, spring plus/minus | Invented (FAQ reimagined) |
| Capabilities | Infinite dual-row draggable marquee | **Adapted** (clientgallery) |
| Capabilities | Drag inertia, scroll-velocity speed / skew / reversal | Invented |
| Contact | Copy-to-clipboard roll, focus underline, magnetic submit | Invented |
| Footer | Curtain rise, wordmark proximity lift | Invented |
| 404 | Custom page in the same type system | Invented |


## Accessibility & performance

- `prefers-reduced-motion`: Lenis is disabled, every GSAP setup bails out (content renders in its final state), and CSS transitions are neutralised.
- Split text keeps the full sentence in `aria-label`; fragments are `aria-hidden`.
- All per-frame work runs on `gsap.ticker` (one RAF shared with Lenis and ScrollTrigger), writes transforms only via `quickSetter`, and idles or pauses off-screen.
- Before first paint, an inline script hides only the hero/header (`html.intro`), so the un-animated hero never flashes. A 3s fallback means content can't stay hidden.

## Contact form

Posts to Netlify Forms (`/public/__forms.html` registers the form at deploy time). Locally the POST fails gracefully and shows an email fallback.

## SEO & link previews

Site URL lives in `siteUrl` in `src/lib/data.ts` — change it there if the domain changes.

- `src/app/opengraph-image.tsx` renders the 1200×630 share card at build time (fonts in `assets/og/`). `netlify.toml` serves it as `image/png`.
- `src/app/sitemap.ts`, `src/app/robots.ts` → `/sitemap.xml`, `/robots.txt`.
- `src/app/page.tsx` embeds schema.org `Person` JSON-LD (name, role, education, profiles).
- After deploying, refresh cached previews with LinkedIn Post Inspector (linkedin.com/post-inspector).
