export const fmt = (n: number | undefined) =>
  n === undefined || !Number.isFinite(n) ? "—" : n.toFixed(2);
