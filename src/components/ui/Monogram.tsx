import { pieces, pieceToSvgPath, core, MARK } from "@/lib/monogram";

/**
 * The DV mark as SVG — same construction as the 3D sculpture. Used as the
 * no-WebGL / reduced-motion visual and as the small header logo.
 */
export default function Monogram({ className = "", detailed = true, title }: { className?: string; detailed?: boolean; title?: string }) {
  const id = detailed ? "dvm" : "dvs";
  const order = ["plate", "stem", "bowl", "vHair", "vHeavy"];
  const sorted = [...pieces].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const fy = (y: number) => MARK.height - y;
  return (
    <svg
      className={className}
      viewBox={`-6 -6 ${MARK.width + 12} ${MARK.height + 12}`}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {detailed ? (
        <defs>
          <linearGradient id={`${id}-ti`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f6f7f9" />
            <stop offset="0.45" stopColor="#a9afb8" />
            <stop offset="0.55" stopColor="#dfe2e7" />
            <stop offset="1" stopColor="#7d838d" />
          </linearGradient>
          <linearGradient id={`${id}-cr`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.48" stopColor="#c3c9d1" />
            <stop offset="0.52" stopColor="#3f4550" />
            <stop offset="0.8" stopColor="#c9e5ff" />
            <stop offset="1" stopColor="#eef1f5" />
          </linearGradient>
        </defs>
      ) : null}
      {sorted.map((p) => {
        const fill = !detailed
          ? "currentColor"
          : p.material === "graphite"
            ? "#dbe6f3"
            : p.material === "chrome"
              ? `url(#${id}-cr)`
              : `url(#${id}-ti)`;
        if (!detailed && p.id === "plate") return null;
        return (
          <path
            key={p.id}
            d={pieceToSvgPath(p)}
            fill={fill}
            fillRule="evenodd"
            stroke={detailed && p.id === "vHeavy" ? "#f8f8f6" : "none"}
            fillOpacity={detailed && p.material === "graphite" ? 0.8 : 1}
            strokeWidth={detailed ? 2.4 : 0}
            paintOrder="stroke"
          />
        );
      })}
      {detailed ? (
        <>
          <rect x={core.bar.x - 1.6} y={fy(core.bar.y1)} width="3.2" height={core.bar.y1 - core.bar.y0} fill="#315bff" />
          {core.rivets.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={fy(y)} r="1.6" fill="#315bff" />
          ))}
        </>
      ) : null}
    </svg>
  );
}
