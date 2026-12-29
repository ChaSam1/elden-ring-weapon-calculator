type Timing = { calls: number; totalMs: number; maxMs: number };
const timings = new Map<string, Timing>();
let enabled = false;

export function recordWork(name: string, ms: number): void {
  if (!enabled) return;
  const timing = timings.get(name) ?? { calls: 0, totalMs: 0, maxMs: 0 };
  timing.calls += 1;
  timing.totalMs += ms;
  timing.maxMs = Math.max(timing.maxMs, ms);
  timings.set(name, timing);
}

export function measureWork<T>(name: string, work: () => T): T {
  if (!enabled) return work();
  const start = performance.now();
  try {
    return work();
  } finally {
    recordWork(name, performance.now() - start);
  }
}

// Explicit opt-in; no network transmission, no persistent storage.
if (typeof window !== "undefined") {
  const target = window as Window & {
    errPerf?: { start: () => void; report: () => void; stop: () => void };
  };
  const report = () =>
    console.table(
      [...timings].map(([stage, t]) => ({
        stage,
        calls: t.calls,
        totalMs: +t.totalMs.toFixed(2),
        meanMs: +(t.totalMs / t.calls).toFixed(2),
        maxMs: +t.maxMs.toFixed(2),
      })),
    );
  target.errPerf = {
    start() {
      timings.clear();
      enabled = true;
    },
    report,
    stop() {
      enabled = false;
      report();
    },
  };
}
