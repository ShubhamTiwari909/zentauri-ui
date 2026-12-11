export type Rgba = readonly [r: number, g: number, b: number, a: number];

/** Exact at both ends: lerp(a, b, 0) === a and lerp(a, b, 1) === b. */
export const lerp = (from: number, to: number, progress: number) =>
  from * (1 - progress) + to * progress;

/** Parse #rgb, #rrggbb or #rrggbbaa into 0–255 channels. The schema guarantees the format. */
export function parseHex(hex: string): Rgba {
  let digits = hex.slice(1);
  if (digits.length === 3) digits = [...digits].map((d) => d + d).join("");
  if (digits.length === 6) digits += "ff";
  const channel = (i: number) => Number.parseInt(digits.slice(i * 2, i * 2 + 2), 16);
  return [channel(0), channel(1), channel(2), channel(3)];
}

const toHexPair = (value: number) =>
  Math.round(Math.min(255, Math.max(0, value)))
    .toString(16)
    .padStart(2, "0");

/** #rrggbb when fully opaque, #rrggbbaa otherwise. Lowercase. */
export function formatHex([r, g, b, a]: Rgba): string {
  const rgb = `#${toHexPair(r)}${toHexPair(g)}${toHexPair(b)}`;
  return Math.round(a) >= 255 ? rgb : `${rgb}${toHexPair(a)}`;
}

/** Channel-wise interpolation in gamma-encoded sRGB, alpha included (ADR 0001). */
export function mixColor(from: string, to: string, progress: number): string {
  const a = parseHex(from);
  const b = parseHex(to);
  return formatHex([
    lerp(a[0], b[0], progress),
    lerp(a[1], b[1], progress),
    lerp(a[2], b[2], progress),
    lerp(a[3], b[3], progress),
  ]);
}

const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;

/** Path data split into its numbers and the template around them ("M # # L # #"). */
export function pathTemplate(d: string): { template: string; numbers: number[] } {
  const numbers: number[] = [];
  const template = d.replace(NUMBER, (match) => {
    numbers.push(Number(match));
    return "#";
  });
  return { template: template.replace(/\s+/g, " ").trim(), numbers };
}

/**
 * Morph between two paths that share a template, number by number (schema v5), as GSAP and
 * Motion interpolate path strings. Numbers keep three decimals. Paths that don't share a
 * template hold the earlier one.
 */
export function mixPath(from: string, to: string, progress: number): string {
  const a = pathTemplate(from);
  const b = pathTemplate(to);
  if (a.template !== b.template || a.numbers.length !== b.numbers.length) {
    return progress < 1 ? from : to;
  }
  let i = 0;
  return from.replace(NUMBER, () => {
    const value = lerp(a.numbers[i]!, b.numbers[i]!, progress);
    i++;
    return String(Number(value.toFixed(3)));
  });
}
