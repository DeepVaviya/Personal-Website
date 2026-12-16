import { createElement, Fragment, type ElementType } from "react";

/**
 * Splits text into masked words: <span.mask><span.mask-inner>word</span></span>.
 * Screen readers get the full sentence via aria-label; the fragments are hidden.
 * Animate `.mask-inner` with riseIn() — or `.word` for scroll-filled text.
 */
export default function SplitWords({
  text,
  as = "span",
  className,
  innerClassName = "",
  mode = "mask",
}: {
  text: string;
  as?: ElementType;
  className?: string;
  innerClassName?: string;
  /** "mask" = clipped rise reveal, "fill" = plain words for scrub fill */
  mode?: "mask" | "fill";
}) {
  const words = text.split(" ");
  return createElement(
    as,
    { className, "aria-label": text },
    words.map((w, i) => (
      <Fragment key={i}>
        {mode === "mask" ? (
          <span className="mask" aria-hidden="true">
            <span className={`mask-inner ${innerClassName}`}>{w}</span>
          </span>
        ) : (
          <span className={`word ${innerClassName}`} aria-hidden="true">
            {w}
          </span>
        )}
        {i < words.length - 1 ? " " : null}
      </Fragment>
    )),
  );
}
