export type PerformanceTier = "full" | "balanced" | "massive";

export type PerformanceProfile = {
  tier: PerformanceTier;
  batchedNotes: boolean;
  maxPixelRatio: number;
  maxGraphEdges: number;
  baseLabelBudget: number;
  focusLabelBudget: number;
  pointSizeScale: number;
  targetFps: number;
};

const FULL_PROFILE: PerformanceProfile = {
  tier: "full",
  batchedNotes: false,
  maxPixelRatio: 1.8,
  maxGraphEdges: Number.POSITIVE_INFINITY,
  baseLabelBudget: Number.POSITIVE_INFINITY,
  focusLabelBudget: Number.POSITIVE_INFINITY,
  pointSizeScale: 1,
  targetFps: 60,
};

const BALANCED_PROFILE: PerformanceProfile = {
  tier: "balanced",
  batchedNotes: true,
  maxPixelRatio: 1.45,
  maxGraphEdges: 10_000,
  baseLabelBudget: 220,
  focusLabelBudget: 180,
  pointSizeScale: 0.96,
  targetFps: 50,
};

const MASSIVE_PROFILE: PerformanceProfile = {
  tier: "massive",
  batchedNotes: true,
  maxPixelRatio: 1.15,
  maxGraphEdges: 14_000,
  baseLabelBudget: 120,
  focusLabelBudget: 140,
  pointSizeScale: 0.86,
  targetFps: 36,
};

export function performanceProfileFor(nodeCount: number): PerformanceProfile {
  if (nodeCount <= 800) return FULL_PROFILE;
  if (nodeCount <= 5_000) return BALANCED_PROFILE;
  return MASSIVE_PROFILE;
}

// Notes and links are drawn with additive blending, so their light adds up.
// Above these amounts each of them gets less, otherwise a large vault turns into a white ball.
const FULL_LIGHT_NOTES = 450;
const FULL_LIGHT_LINES = 1_500;

/** Share of the full glow for each of the notes that are lit at the same time. */
export function noteLight(litNotes: number) {
  return Math.min(1, FULL_LIGHT_NOTES / Math.max(1, litNotes));
}

/** Point size that keeps the total lit area about the same for any number of notes. */
export function notePointScale(litNotes: number) {
  return Math.max(0.3, Math.sqrt(noteLight(litNotes)));
}

/** The glow setting in percent as a factor: 1 is the original look, 0 leaves plain dots. */
export function glowFactor(percent: unknown) {
  return typeof percent === "number" && Number.isFinite(percent) ? Math.min(200, Math.max(0, percent)) / 100 : 1;
}

export function lineOpacity(lineCount: number) {
  return 0.25 * Math.min(1, FULL_LIGHT_LINES / Math.max(1, lineCount));
}

export function sampleEvenly<T>(items: readonly T[], budget: number): T[] {
  if (!Number.isFinite(budget) || items.length <= budget) return [...items];
  const safeBudget = Math.max(0, Math.trunc(budget));
  if (safeBudget === 0) return [];
  const stride = items.length / safeBudget;
  return Array.from({ length: safeBudget }, (_, index) => items[Math.floor(index * stride)]);
}
