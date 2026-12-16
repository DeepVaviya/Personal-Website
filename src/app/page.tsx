import Header from "@/components/sections/Header";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Work from "@/components/sections/Work";
import Impact from "@/components/sections/Impact";
import Journey from "@/components/sections/Journey";
import Capabilities from "@/components/sections/Capabilities";
import Contact from "@/components/sections/Contact";
import Footer from "@/components/sections/Footer";
import IntroGate from "@/components/providers/IntroGate";
import Loader from "@/components/providers/Loader";
import WebGLStage from "@/components/providers/WebGLStage";
import Theme from "@/components/providers/Theme";
import { person, siteUrl, socials } from "@/lib/data";

// schema.org Person — lets search engines show name, role and profiles correctly.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: person.name,
  url: siteUrl,
  image: `${siteUrl}${person.photo}`,
  jobTitle: person.role,
  description: person.tagline,
  email: `mailto:${person.email}`,
  address: { "@type": "PostalAddress", addressLocality: "Mumbai", addressCountry: "IN" },
  alumniOf: [
    { "@type": "CollegeOrUniversity", name: "Shah & Anchor Engineering College" },
    { "@type": "EducationalOrganization", name: "Vidyalankar Polytechnic" },
  ],
  knowsAbout: ["React", "Next.js", "Node.js", "Python", "FastAPI", "MongoDB", "TypeScript", "AI"],
  sameAs: socials.map((s) => s.url),
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      {/* Persistent WebGL layer (decorative, sits between the page colour and the content) */}
      <WebGLStage />
      <div className="grain" aria-hidden="true" />
      <Loader />
      <Header />
      <main id="main">
        <Hero />
        <About />
        <Work />
        <Impact />
        <Journey />
        <Capabilities />
        <Contact />
      </main>
      <Footer />
      <Theme />
      <IntroGate />
    </>
  );
}
