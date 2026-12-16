// All personal content lives here — sourced from ../Portfolio/src/lib/data.ts.
// Edit this file to update copy; components never hard-code personal data.

export const siteUrl = "https://deepvaviya.netlify.app";

export const person = {
  name: "Deep Vaviya",
  firstName: "Deep",
  lastName: "Vaviya",
  role: "Full-Stack Developer",
  tagline: "Building intelligent, scalable software at the intersection of AI and web.",
  email: "deepvaviya16@gmail.com",
  phone: "+91 9004946606",
  location: "Mumbai, India",
  timeZone: "Asia/Kolkata",
  resumeUrl: "/deep_vaviya_resume.pdf",
  photo: "/images/me_photo.jpg",
  photoWebp: "/images/opt/me_photo.webp",
  photoSize: { width: 556, height: 688 },
  statement:
    "Computer Engineering student and full-stack developer shipping scalable web applications and AI-powered systems — from real-time dashboards to computer-vision health monitors. I thrive at the intersection of clean engineering and creative problem-solving.",
  about:
    "I build with React, Node.js, FastAPI and MongoDB. As a Software Development Intern at BZTech Pvt. Ltd. I developed REST APIs and optimised database operations for production use, and my work on interfaces earned Best UI/UX at the Hackverse 2.0 National Hackathon.",
};

/** Words cycled in the hero line "I build ___". */
export const heroRoles = ["interfaces", "AI systems", "real-time apps", "scalable APIs"];

export const socials = [
  { name: "GitHub", url: "https://github.com/DeepVaviya" },
  { name: "LinkedIn", url: "https://www.linkedin.com/in/deep-vaviya-7958ba271/" },
  { name: "Instagram", url: "https://www.instagram.com/_deep_vaviya_/" },
  { name: "Twitter", url: "https://twitter.com/_deep_vaviya_" },
];

export interface Project {
  title: string;
  kind: string;
  description: string;
  tech: string[];
  githubUrl: string;
  liveUrl: string | null;
  image: string;
  /** Optimised WebP of the same screenshot (originals kept in /images). */
  screen: { src: string; small: string; width: number; height: number };
  /** Art direction for the project's 3D environment (presentation only). */
  /** color: accent / light · glow: backdrop halo · bg, fg, muted: page chapter · dark: graphite set */
  look: { name: string; color: string; glow: string; bg: string; fg: string; muted: string; dark?: "graphite" | "espresso" };
}

export const projects: Project[] = [
  {
    title: "Vital Sense",
    kind: "AI · Health",
    description:
      "Contactless vital-sign monitoring from a webcam. Remote photoplethysmography reads subtle skin-colour changes in real time, with AI health suggestions powered by Llama 3.3 70B on Groq.",
    tech: ["Python", "FastAPI", "React", "MongoDB", "WebSockets"],
    githubUrl: "https://github.com/DeepVaviya/Vital-Sense",
    liveUrl: "https://pulse-vision.netlify.app/",
    image: "/images/project6.png",
    screen: { src: "/images/opt/project6-1600.webp", small: "/images/opt/project6-960.webp", width: 1362, height: 633 },
    look: { name: "Mint white & emerald", color: "#0f9f68", glow: "#bfead4", bg: "#eef5f1", fg: "#17181c", muted: "#5b6660" },
  },
  {
    title: "Voice Trace",
    kind: "AI · Fintech",
    description:
      "Voice-to-business-intelligence for street vendors. Whisper transcription becomes structured ledgers, micro-loan readiness tracking and weather-aware stock predictions.",
    tech: ["Node.js", "React", "MongoDB", "OpenAI", "Express"],
    githubUrl: "https://github.com/DeepVaviya/Voice-Trace",
    liveUrl: "https://voicetracee.netlify.app/",
    image: "/images/project7.png",
    screen: { src: "/images/opt/project7-1600.webp", small: "/images/opt/project7-960.webp", width: 1365, height: 632 },
    look: { name: "Graphite & violet", color: "#9a83ff", glow: "#3a2c8a", bg: "#17181c", fg: "#f8f8f6", muted: "#a9aeb8", dark: "graphite" },
  },
  {
    title: "Split It Out",
    kind: "Web App",
    description:
      "An expense-splitting app for groups and roommates — divide bills and track shared expenses with real-time calculations.",
    tech: ["React", "Vite", "JavaScript", "CSS"],
    githubUrl: "https://github.com/DeepVaviya/Split-It-Out",
    liveUrl: "https://split-it-out.netlify.app/",
    image: "/images/project4.png",
    screen: { src: "/images/opt/project4-1600.webp", small: "/images/opt/project4-960.webp", width: 1365, height: 631 },
    look: { name: "Mint & platinum", color: "#2fb386", glow: "#d3f1e6", bg: "#e9eeed", fg: "#17181c", muted: "#5a6366" },
  },
  {
    title: "The Soul Art",
    kind: "Client Site",
    description:
      "A multi-page portfolio for a creative studio — categorised gallery, fast load times, responsive layout and SEO built in.",
    tech: ["HTML5", "CSS3", "JavaScript", "SEO"],
    githubUrl: "https://github.com/DeepVaviya/The-Soul-Art",
    liveUrl: "https://mehendibyishita.in",
    image: "/images/project5.png",
    screen: { src: "/images/opt/project5-1600.webp", small: "/images/opt/project5-960.webp", width: 1349, height: 634 },
    look: { name: "Warm espresso & champagne", color: "#d9b98a", glow: "#5a4426", bg: "#1b1815", fg: "#f3f0ea", muted: "#a89f92", dark: "espresso" },
  },
  {
    title: "ERP Billing",
    kind: "Business System",
    description:
      "Inventory and order management with a metrics dashboard — products, revenue, orders — plus modules for brands, categories, invoices and reports.",
    tech: ["PHP", "MySQL", "JavaScript", "HTML", "CSS"],
    githubUrl: "https://github.com/DeepVaviya/ERP-Billing-System",
    liveUrl: null,
    image: "/images/project1.png",
    screen: { src: "/images/opt/project1-1600.webp", small: "/images/opt/project1-960.webp", width: 1920, height: 1080 },
    look: { name: "Silver & electric blue", color: "#315bff", glow: "#c9e5ff", bg: "#e7eaef", fg: "#17181c", muted: "#5d636e" },
  },
];

export interface Stat {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  pad?: number;
  label: string;
  caption: string;
  tone: "ink" | "stone" | "accent" | "paper";
}

export const stats: Stat[] = [
  {
    value: 1,
    prefix: "#",
    label: "Best UI/UX",
    caption: "Winner at the Hackverse 2.0 National Hackathon.",
    tone: "ink",
  },
  {
    value: 5,
    pad: 2,
    label: "Products shipped",
    caption: "From ERP systems to AI health monitors — four of them live on the web.",
    tone: "stone",
  },
  {
    value: 6,
    pad: 2,
    suffix: "mo",
    label: "In production",
    caption: "Software Development Intern at BZTech — REST APIs, performance and database work.",
    tone: "accent",
  },
  {
    value: 8.82,
    decimals: 2,
    label: "CGPA",
    caption: "B.Tech in Computer Engineering, Shah & Anchor Engineering College.",
    tone: "paper",
  },
];

export interface JourneyItem {
  period: string;
  type: "Work" | "Education" | "Award";
  title: string;
  org: string;
  detail?: string;
  points: string[];
}

export const journey: JourneyItem[] = [
  {
    period: "Dec 2025 — May 2026",
    type: "Work",
    title: "Software Development Intern",
    org: "BZTech Pvt. Ltd., Mumbai",
    points: [
      "Developed full-stack web applications and REST APIs for production use",
      "Improved application performance and optimised database operations",
      "Collaborated through Git workflows — debugging and feature deployment",
    ],
  },
  {
    period: "Hackverse 2.0",
    type: "Award",
    title: "Best UI/UX — Winner",
    org: "National Hackathon",
    points: ["Awarded for interface and experience design at a national-level hackathon"],
  },
  {
    period: "2024 — 2027",
    type: "Education",
    title: "B.Tech, Computer Engineering",
    org: "Shah & Anchor Engineering College",
    detail: "CGPA 8.82",
    points: ["Currently pursuing — CGPA 8.82"],
  },
  {
    period: "2021 — 2024",
    type: "Education",
    title: "Diploma, Computer Engineering",
    org: "Vidyalankar Polytechnic",
    detail: "89.88%",
    points: ["Graduated with 89.88%"],
  },
  {
    period: "2015 — 2021",
    type: "Education",
    title: "Secondary School Certificate",
    org: "M.D. Bhatia High School, Mumbai",
    detail: "82.20%",
    points: ["Completed with 82.20%"],
  },
];

export const marqueeRows = [
  ["React", "Next.js", "TypeScript", "Node.js", "Three.js", "GSAP"],
  ["Python", "FastAPI", "MongoDB", "WebSockets", "REST APIs", "Git"],
];

export const capabilities = [
  { group: "Interface", items: ["React", "Next.js", "TypeScript", "JavaScript", "Three.js", "GSAP"] },
  { group: "Server", items: ["Node.js", "Express", "Python", "FastAPI", "REST APIs", "WebSockets"] },
  { group: "Data & AI", items: ["MongoDB", "MySQL", "OpenAI Whisper", "Llama on Groq", "rPPG / Vision"] },
  { group: "Craft", items: ["Git workflows", "Performance", "Responsive UI", "SEO", "Motion"] },
];
