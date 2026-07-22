export function normalizeSheetBreakpoints(values: readonly number[]) {
  return [...new Set(values.filter((value) => value > 0 && value <= 1))].sort(
    (left, right) => left - right,
  );
}

export function nearestSheetBreakpoint(
  breakpoints: readonly number[],
  value: number,
) {
  return breakpoints.reduce<number | undefined>((nearest, candidate) => {
    if (nearest === undefined) return candidate;
    return Math.abs(candidate - value) < Math.abs(nearest - value)
      ? candidate
      : nearest;
  }, undefined);
}

export function adjacentSheetBreakpoint(
  breakpoints: readonly number[],
  current: number,
  direction: "up" | "down",
) {
  const normalized = normalizeSheetBreakpoints(breakpoints);
  if (direction === "up")
    return normalized.find((value) => value > current + 0.001);
  return [...normalized].reverse().find((value) => value < current - 0.001);
}
