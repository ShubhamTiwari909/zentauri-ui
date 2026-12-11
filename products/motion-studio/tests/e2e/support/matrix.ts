/**
 * Which export targets the end-to-end suite builds and runs (ADR 0020). `E2E_MATRIX=full`, the
 * default, runs every target of every sample. `E2E_MATRIX=pairwise` runs, on every sample, a
 * smaller set of targets that still puts every pair of choices together at least once (React
 * with Motion, Tailwind with TypeScript, Astro with GSAP, and so on): bugs between two adapters
 * show up, without building every combination. Today that is 20 targets of 96.
 */

export type Matrix = "full" | "pairwise";

export const MATRIX: Matrix = process.env.E2E_MATRIX === "pairwise" ? "pairwise" : "full";

/** A target id's choices: "react-tailwind-motion-ts" → ["react", "tailwind", "motion", "ts"]. */
const choices = (target: string) => target.split("-");

/** Every pair of choices a target puts together, as "dimension:value" keys. */
function pairsOf(target: string): string[] {
  const parts = choices(target);
  const pairs: string[] = [];
  for (let i = 0; i < parts.length; i++)
    for (let j = i + 1; j < parts.length; j++) pairs.push(`${i}:${parts[i]}|${j}:${parts[j]}`);
  return pairs;
}

/**
 * The fewest targets, picked greedily and in order, that together put every pair of choices
 * together. Deterministic, so every run and every shard picks the same ones.
 */
export function pairwiseTargets(targets: readonly string[]): string[] {
  const uncovered = new Set(targets.flatMap(pairsOf));
  const picked: string[] = [];
  while (uncovered.size > 0) {
    let best = targets[0]!;
    let gain = -1;
    for (const target of targets) {
      const covers = pairsOf(target).filter((pair) => uncovered.has(pair)).length;
      if (covers > gain) [best, gain] = [target, covers];
    }
    picked.push(best);
    for (const pair of pairsOf(best)) uncovered.delete(pair);
  }
  return targets.filter((target) => picked.includes(target));
}

/** The targets to build and run, in their original order. */
export const selectTargets = (targets: readonly string[], matrix: Matrix = MATRIX): string[] =>
  matrix === "full" ? [...targets] : pairwiseTargets(targets);
