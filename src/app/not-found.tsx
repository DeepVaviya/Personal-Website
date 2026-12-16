import Link from "next/link";
import { person } from "@/lib/data";
import ArrowIcon from "@/components/ui/ArrowIcon";

export const metadata = { title: `Page not found — ${person.name}` };

export default function NotFound() {
  return (
    <main className="gutter flex min-h-svh flex-col justify-between py-6 sm:py-8">
      <div className="flex justify-between font-mono text-[11px] uppercase tracking-[0.12em]">
        <Link href="/">{person.name}</Link>
        <span className="text-muted">Error 404</span>
      </div>

      <div>
        <p className="text-[clamp(7rem,30vw,26rem)] font-medium leading-[0.8] tracking-[-0.07em]">
          4<span className="font-serif font-normal italic tracking-[-0.02em]">0</span>4
        </p>
        <div className="rule mt-8" />
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <p className="max-w-sm text-lg leading-snug">This page doesn&apos;t exist — but the rest of the portfolio does.</p>
          <Link href="/" className="btn-pill">
            <span>Back home</span>
            <span className="btn-arrow" aria-hidden="true">
              <ArrowIcon />
              <ArrowIcon />
            </span>
          </Link>
        </div>
      </div>
    </main>
  );
}
