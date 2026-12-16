/**
 * Rolling digits. Each digit is a clipped column holding 0–9 twice; the
 * column's resting position (CSS var --d) shows the real value, so the
 * number is correct with or without JavaScript. Animate `.odo-strip`
 * yPercent from 0 to -(10 + d) * 5 for a full roll.
 */
export default function Odometer({ value, className = "" }: { value: string; className?: string }) {
  return (
    <span className={`odo ${className}`} aria-hidden="true">
      {value.split("").map((ch, i) =>
        /\d/.test(ch) ? (
          <span key={i} className="odo-col">
            <span className="odo-strip" data-d={ch} style={{ ["--d" as string]: 10 + Number(ch) }}>
              {"01234567890123456789".split("").map((d, k) => (
                <span key={k}>{d}</span>
              ))}
            </span>
          </span>
        ) : (
          <span key={i} className="odo-sym">
            {ch}
          </span>
        ),
      )}
    </span>
  );
}
