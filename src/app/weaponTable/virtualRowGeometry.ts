// Heights are measured in CSS pixels. Offsets include the end sentinel.
export function rowOffsets(
  estimates: readonly number[],
  measured: ReadonlyMap<number, number>,
): number[] {
  const offsets = [0];
  for (let i = 0; i < estimates.length; i++) {
    offsets.push(offsets[i] + (measured.get(i) ?? estimates[i]));
  }
  return offsets;
}

// Return the row containing y, clamped to the available rows.
export function rowIndexAt(offsets: readonly number[], y: number): number {
  if (offsets.length <= 1) return 0;
  let lo = 0;
  let hi = offsets.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >>> 1;
    if (offsets[mid] <= y) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function virtualRange(
  offsets: readonly number[],
  top: number,
  height: number,
  overscan = 320,
) {
  const count = offsets.length - 1;
  if (count <= 0) return { start: 0, end: 0, before: 0, after: 0 };
  const start = rowIndexAt(offsets, Math.max(0, top - overscan));
  const end = Math.min(count, rowIndexAt(offsets, Math.max(0, top + height + overscan)) + 1);
  return { start, end, before: offsets[start], after: offsets[count] - offsets[end] };
}
