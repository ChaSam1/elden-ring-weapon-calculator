import { memo, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { WeaponTableRowData, WeaponTableRowGroup } from "./WeaponTable.tsx";
import { rowIndexAt, rowOffsets, virtualRange } from "./virtualRowGeometry.ts";

type Entry =
  | { key: string; name: string; row?: never; stripe?: never }
  | { key: string; row: WeaponTableRowData; stripe: boolean; name?: never };

type Props = {
  groups: readonly WeaponTableRowGroup[];
  compact: boolean;
  // A stable identity for changes that can affect cell wrapping/height.
  columnIdentity: object;
  renderRow(row: WeaponTableRowData, index: number, stripe: boolean): ReactNode;
  renderHeader(name: string, index: number): ReactNode;
};

function makeEntries(groups: readonly WeaponTableRowGroup[]): Entry[] {
  return groups.flatMap((group) => {
    const entries: Entry[] = [];
    if (group.name != null) entries.push({ key: group.key + ":header", name: group.name });
    group.rows.forEach((row, i) =>
      entries.push({
        key: group.key + ":row:" + i,
        row,
        stripe: (i + (group.name != null ? 1 : 0)) % 2 === 0,
      }),
    );
    return entries;
  });
}

// The viewport and full-width table header stay in the original Radix ScrollArea.
// Only the row body is windowed; regular flow preserves sticky horizontal cells.
export const VirtualWeaponRows = memo(function VirtualWeaponRows({
  groups,
  compact,
  columnIdentity,
  renderRow,
  renderHeader,
}: Props) {
  const body = useRef<HTMLDivElement>(null);
  const entries = useMemo(() => makeEntries(groups), [groups]);
  const identity = useMemo(
    () => ({ entries, compact, columnIdentity }),
    [entries, compact, columnIdentity],
  );
  const estimates = useMemo(
    () => entries.map((e) => (e.row ? (compact ? 36 : 48) : 37)),
    [entries, compact],
  );
  const [measurements, setMeasurements] = useState(() => ({
    identity,
    sizes: new Map<number, number>(),
  }));
  const sizes = useMemo(
    () => (measurements.identity === identity ? measurements.sizes : new Map<number, number>()),
    [measurements, identity],
  );
  const offsets = useMemo(() => rowOffsets(estimates, sizes), [estimates, sizes]);
  const [view, setView] = useState({ top: 0, height: 700 });
  const pending = useRef<{ identity: typeof identity; delta: number } | undefined>(undefined);
  const range = virtualRange(offsets, view.top, view.height);
  const { start, end, before, after } = range;

  useLayoutEffect(() => {
    const element = body.current;
    const viewport = element?.closest<HTMLElement>("[data-err-table-viewport]");
    if (!element || !viewport) return;
    let frame = 0;
    const update = () => {
      const top =
        viewport.getBoundingClientRect().top +
        viewport.clientTop -
        element.getBoundingClientRect().top;
      const height = viewport.clientHeight;
      setView((old) => (old.top === top && old.height === height ? old : { top, height }));
    };
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };
    update();
    viewport.addEventListener("scroll", schedule, { passive: true });
    const observer =
      typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(schedule);
    observer?.observe(viewport);
    observer?.observe(element);
    window.addEventListener("resize", schedule);
    return () => {
      viewport.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useLayoutEffect(() => {
    const element = body.current;
    const viewport = element?.closest<HTMLElement>("[data-err-table-viewport]");
    if (!element || !viewport) return;
    if (pending.current?.identity === identity) {
      viewport.scrollTop += pending.current.delta;
      pending.current = undefined;
    } else {
      pending.current = undefined;
    }
    const mounted = Array.from(element.querySelectorAll<HTMLElement>("[data-virtual-index]"));
    const measure = () => {
      const next = new Map(sizes);
      const top =
        viewport.getBoundingClientRect().top +
        viewport.clientTop -
        element.getBoundingClientRect().top;
      const anchor = rowIndexAt(offsets, Math.max(0, top));
      let changed = false;
      let delta = 0;
      for (const node of mounted) {
        const index = Number(node.dataset.virtualIndex);
        if (!Number.isInteger(index) || index < start || index >= end) continue;
        const height = node.getBoundingClientRect().height;
        const old = sizes.get(index) ?? estimates[index];
        if (height <= 0 || Math.abs(height - old) < 0.1) continue;
        next.set(index, height);
        changed = true;
        if (top > 0 && index < anchor) delta += height - old;
      }
      if (changed) {
        pending.current = { identity, delta };
        setMeasurements({ identity, sizes: next });
      }
    };
    measure();
    const observer =
      typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    mounted.forEach((node) => observer?.observe(node));
    return () => observer?.disconnect();
  }, [identity, sizes, estimates, offsets, start, end]);

  return (
    <div ref={body} role="rowgroup" data-virtual-rows="true">
      <div aria-hidden="true" style={{ height: before }} />
      {entries.slice(start, end).map((entry, i) => (
        <div key={entry.key} data-virtual-index={start + i} role="presentation">
          {entry.row
            ? renderRow(entry.row, start + i, entry.stripe)
            : renderHeader(entry.name, start + i)}
        </div>
      ))}
      <div aria-hidden="true" style={{ height: after }} />
    </div>
  );
});
