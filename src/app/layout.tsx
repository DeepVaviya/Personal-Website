import type { Metadata, Viewport } from "next";
import { Inter_Tight, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import SmoothScroll from "@/components/providers/SmoothScroll";
import HtmlFlags from "@/components/providers/HtmlFlags";
import { person, siteUrl } from "@/lib/data";
import "./globals.css";

const sans = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight", display: "swap" });
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

const title = `${person.name} — ${person.role}`;
const description = `${person.name} — Computer Engineering student and full-stack developer in ${person.location}. ${person.tagline}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: person.name,
  authors: [{ name: person.name, url: siteUrl }],
  creator: person.name,
  keywords: [person.name, "full-stack developer", "portfolio", "React", "Next.js", "Node.js", "FastAPI", "AI", "Mumbai"],
  alternates: { canonical: "/" },
  icons: { icon: "/images/logo.png", apple: "/images/logo.png" },
  // og:image / twitter:image come from app/opengraph-image.tsx (generated at build time)
  openGraph: {
    type: "profile",
    url: "/",
    siteName: person.name,
    locale: "en_IN",
    title,
    description: person.tagline,
    firstName: person.firstName,
    lastName: person.lastName,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: person.tagline,
    creator: "@_deep_vaviya_",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f8f8f6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light",
};

// Runs before first paint and decides the experience, so nothing flashes:
//  · motion   — prefers-reduced-motion is not set (scroll choreography, Lenis)
//  · gl-on    — motion + WebGL available (3D canvas; `?gl=0` forces the fallback)
//  · gl-off   — fallback visuals (SVG monogram, inline screenshots)
//  · seen     — repeat visit this session: skip the long opening
const introScript = `(function(){try{var h=document.head,n=h.firstChild,x;while(n){x=n.nextSibling;if(n.nodeType===8||(n.nodeType===3&&!/\\S/.test(n.data)))h.removeChild(n);n=x}}catch(e){}try{var d=document.documentElement,c=d.classList,q=new URLSearchParams(location.search);try{if(sessionStorage.getItem('dv-intro-seen'))c.add('seen')}catch(e){}var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;if(rm){c.add('gl-off');return}c.add('motion');if(q.get('gl')!=='0'&&window.WebGLRenderingContext){c.add('gl-on')}else{c.add('gl-off')}setTimeout(function(){if(!c.contains('js')){c.remove('motion','gl-on');c.add('gl-off')}},8000)}catch(e){}})();`;
// ↑ first, stray comments / blank text that a host injects into <head> (Netlify adds one)
// are removed before React hydrates — React reads them as a mismatch (#418)
// and re-creates the whole document, which would wipe these flags.
// Safety net: if the app bundle never runs (blocked or failed network), drop
// the motion/WebGL layout after 8s so the static page — photo, screenshots,
// SVG monogram — is shown instead of empty stages.

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
      </head>
      <body>
        <HtmlFlags />
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
