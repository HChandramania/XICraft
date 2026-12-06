"use client";

import { useEffect, useState } from "react";
import NumberFlow, { type Format } from "@number-flow/react";

/**
 * Displays a backend-supplied number and animates it in. It starts at `from`
 * (e.g. the baseline value) and rolls to `value` after the first paint.
 * Purely presentational: it never computes anything. NumberFlow honours
 * prefers-reduced-motion and the text is exposed to screen readers as-is.
 */
export function AnimatedNumber({
  value,
  from,
  format,
  className,
  suffix,
}: {
  value: number;
  from?: number;
  format?: Format;
  className?: string;
  suffix?: string;
}) {
  const [shown, setShown] = useState(from ?? value);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(value));
    return () => cancelAnimationFrame(id);
  }, [value]);
  return <NumberFlow value={shown} format={format} suffix={suffix} className={className} willChange />;
}

export const percentFormat = (digits = 0): Format => ({
  style: "percent",
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
});

export const fixedFormat = (digits: number): Format => ({
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
});
