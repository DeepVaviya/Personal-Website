"use client";

import { useEffect, useState } from "react";

/** Live wall-clock for a time zone. Renders a placeholder until mounted (no hydration mismatch). */
export default function LocalTime({ timeZone, className }: { timeZone: string; className?: string }) {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const update = () => setTime(fmt.format(new Date()));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [timeZone]);

  return (
    <span className={`tabular-nums ${className ?? ""}`} suppressHydrationWarning>
      {time ?? "--:--:--"}
    </span>
  );
}
